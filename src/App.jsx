import { useEffect, useMemo, useState } from 'react'
import {
  Activity, ArrowUpRight, Bell, Blocks, Building2, CalendarDays, CheckCircle2,
  ChevronDown, ClipboardCheck, ClipboardList, Clock3, FileText, Gauge, HardHat,
  LayoutDashboard, LogOut, Menu, Package, Plus, Search, ShieldCheck, Users,
  Wallet, X
} from 'lucide-react'
import { isSupabaseConfigured, supabase } from './lib/supabase'

const navGroups = [
  { label: 'WORKSPACE', items: [['Overview', LayoutDashboard], ['Projects', Building2], ['DPR Management', ClipboardList], ['Project Planning', CalendarDays], ['Drawing Register', FileText]] },
  { label: 'SITE OPERATIONS', items: [['Manpower & Attendance', Users], ['Material Management', Package], ['Equipment & Machinery', Gauge], ['Quality Control', ClipboardCheck], ['Safety Management', ShieldCheck]] },
  { label: 'COMMERCIAL', items: [['Vendor Billing', Wallet], ['Customer Billing', ClipboardList], ['Reports & Analytics', Activity]] },
]
const departments = ['Structure', 'Pressure Part', 'Non Pressure Part', 'Rotary Part', 'Bunker', 'LP Piping', 'Trim Piping']

const operationalModules = {
 'Project Planning': { key:'planning', heading:'Project Planning & Targets', description:'Project activities, milestones, planned dates and budget tracking.', fields:[['activity','Activity / Milestone','text'],['department','Department','select'],['start_date','Planned Start','date'],['end_date','Planned Finish','date'],['target','Target / Scope','text'],['budget','Budget (₹)','number']] },
 'Drawing Register': { key:'drawings', heading:'Drawing Register', description:'Drawing number, revision, department and drawing document link.', fields:[['drawing_no','Drawing Number','text'],['revision','Revision','text'],['department','Department','select'],['discipline','Drawing Type','text'],['file_url','File URL / Storage Link','url'],['remarks','Remarks','text']] },
 'Manpower & Attendance': { key:'manpower', heading:'Manpower & Attendance', description:'Daily manpower deployment, trade-wise strength and attendance.', fields:[['employee_name','Worker / Employee Name','text'],['trade','Trade / Category','text'],['attendance','Attendance','select-attendance'],['shift','Shift','text'],['hours','Working Hours','number'],['remarks','Remarks','text']] },
 'Material Management': { key:'materials', heading:'Material Management', description:'Material receipt, issue, balance and vendor tracking.', fields:[['item_name','Material / Item Name','text'],['item_code','Item Code','text'],['store_location','Store / Location','text'],['vendor','Vendor Name','text'],['movement','Movement Type','select-movement'],['remarks','Remarks','text']] },
 'Equipment & Machinery': { key:'equipment', heading:'Equipment & Machinery', description:'Equipment deployment, operating hours and maintenance status.', fields:[['equipment_name','Equipment Name','text'],['equipment_no','Equipment ID / Number','text'],['operator','Operator','text'],['working_hours','Working Hours','number'],['condition','Condition','select-condition'],['maintenance_due','Next Maintenance','date']] },
 'Quality Control': { key:'quality', heading:'Quality Control & Inspection', description:'Inspection requests, test results, observations and closure.', fields:[['inspection_no','Inspection / ITP No.','text'],['activity','Activity / Area','text'],['inspection_type','Inspection Type','text'],['result','Result','select-result'],['inspector','Inspector','text'],['remarks','Observation / Remarks','text']] },
 'Safety Management': { key:'safety', heading:'Safety Management', description:'Safety observations, toolbox talks, incidents and corrective actions.', fields:[['safety_ref','Observation / Incident No.','text'],['category','Category','text'],['severity','Severity','select-severity'],['reported_by','Reported By','text'],['corrective_action','Corrective Action','text'],['closed_date','Closure Date','date']] },
 'Vendor Billing': { key:'vendor_billing', heading:'Vendor Billing & Payments', description:'Vendor RA bills, certified amounts, deductions and payment status.', fields:[['vendor_name','Vendor / Agency','text'],['bill_period','Bill Period','text'],['bill_type','Bill Type','text'],['gross_amount','Gross Amount (₹)','number'],['deductions','Deductions (₹)','number'],['passed_amount','Passed Amount (₹)','number'],['paid_amount','Paid Amount (₹)','number']] },
 'Customer Billing': { key:'customer_billing', heading:'Customer Billing & Receipts', description:'Customer RA bills, submitted value, certified value and receipts.', fields:[['customer_name','Customer / Client','text'],['bill_period','Bill Period','text'],['bill_type','Bill Type','text'],['submitted_amount','Submitted Amount (₹)','number'],['certified_amount','Certified Amount (₹)','number'],['received_amount','Received Amount (₹)','number'],['gst_amount','GST Amount (₹)','number']] }
}
const departmentOptions = ['Structure','Pressure Part','Non Pressure Part','Rotary Part','Bunker','LP Piping','Trim Piping']


function Login({ onLogin }) {
  const [loginType, setLoginType] = useState('employee')
  const [mode, setMode] = useState('login')
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function submit(e) {
    e.preventDefault(); setBusy(true); setError(''); setNotice('')
    if (mode === 'register') {
      if (password.length < 8) { setBusy(false); return setError('Password kam se kam 8 characters ka hona chahiye.') }
      if (password !== confirmPassword) { setBusy(false); return setError('Password aur Confirm Password match nahi karte.') }
      const { data, error: signupError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { full_name: fullName.trim(), phone: phone.trim() } }
      })
      if (signupError) { setBusy(false); return setError(signupError.message || 'Registration nahi ho paya.') }
      if (data.session) await supabase.auth.signOut()
      setBusy(false)
      setPassword(''); setConfirmPassword('')
      setNotice('Registration submit ho gaya. Email verification (agar enabled hai) complete karein. Admin approval aur project assignment ke baad hi login kar paayenge.')
      setMode('login')
      return
    }
    const { data, error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    if (authError) { setBusy(false); return setError('Login ID ya password sahi nahi hai.') }
    const { data: profile, error: profileError } = await supabase.from('profiles').select('global_role,is_active').eq('id', data.user.id).single()
    if (profileError || !profile || !profile.is_active) {
      await supabase.auth.signOut(); setBusy(false)
      return setError('Account abhi Admin approval ka intezar kar raha hai.')
    }
    if (loginType === 'admin' && profile.global_role !== 'super_admin') {
      await supabase.auth.signOut(); setBusy(false)
      return setError('Yeh Admin account nahi hai. Employee Login chunein.')
    }
    if (loginType === 'employee' && profile.global_role === 'super_admin') {
      await supabase.auth.signOut(); setBusy(false)
      return setError('Admin account ke liye Admin Login chunein.')
    }
    setBusy(false)
    onLogin(data.user)
  }
  return <div className="login-screen"><form className="login-card" onSubmit={submit}>
    <div className="login-brand"><span><Blocks size={26}/></span><div><b>PE ERECTORS</b><small>BOILER ERECTION ERP</small></div></div>
    <div className="login-kicker">SECURE PROJECT WORKSPACE</div><h1>{mode==='register'?'Create Employee Account':'Welcome back'}</h1><p>{mode==='register'?'Apna account khud banayein. Admin approval zaroori hai.':'Apne account se login karein.'}</p>
    {mode==='login' ? <div className="login-type-switch"><button type="button" className={loginType==='admin'?'selected':''} onClick={()=>{setLoginType('admin');setError('');setNotice('')}}>Admin Login</button><button type="button" className={loginType==='employee'?'selected':''} onClick={()=>{setLoginType('employee');setError('');setNotice('')}}>Employee Login</button></div> : <>
      <label>Full Name *<input required autoComplete="name" value={fullName} onChange={e=>setFullName(e.target.value)} placeholder="Your full name"/></label>
      <label>Mobile Number<input type="tel" autoComplete="tel" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="Mobile number"/></label>
    </>}
    <label>Email / Login ID *<input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="name@company.com"/></label>
    <label>Password *<input type="password" autoComplete={mode==='register'?'new-password':'current-password'} minLength={8} required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter your password"/></label>
    {mode==='register' && <label>Confirm Password *<input type="password" autoComplete="new-password" minLength={8} required value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} placeholder="Re-enter your password"/></label>}
    {error && <div className="form-error">{error}</div>}
    {notice && <div className="user-success"><CheckCircle2 size={16}/>{notice}</div>}
    {!isSupabaseConfigured && <div className="form-error">Supabase connection is not configured. Add the publishable key in deployment environment.</div>}
    <button className="gold-btn login-submit" disabled={busy || !isSupabaseConfigured}>{busy ? 'Please wait…' : mode==='register' ? 'Create Account' : loginType==='admin' ? 'Admin Sign In' : 'Employee Sign In'}</button>
    <button type="button" className="auth-mode-btn" onClick={()=>{setMode(mode==='register'?'login':'register');setError('');setNotice('')}}>{mode==='register'?'Already registered? Login':'New employee? Create account'}</button>
    <small className="login-foot"><ShieldCheck size={13}/> New accounts need Admin approval and project assignment.</small>
  </form></div>
}


function DPRModule({ projectId, projects, profile, userId }) {
  const [rows, setRows] = useState([])
  const [loadingRows, setLoadingRows] = useState(false)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [department, setDepartment] = useState('all')
  const [projectRole, setProjectRole] = useState('')
  const blank = () => ({ work_date: new Date().toLocaleDateString('en-CA'), department: 'Structure', pg: '', ma: '', du: '', description: '', quantity: '', unit_weight: '', pre_assembly: '0', placement: '0', alignment: '0', bolting: '0', remarks: '' })
  const [form, setForm] = useState(blank())
  const [editing, setEditing] = useState(null)
  const isAdmin = profile.global_role === 'super_admin' || projectRole === 'admin'
  useEffect(() => { let alive=true; async function role(){ if(!projectId || projectId==='all'){setProjectRole('');return} const {data}=await supabase.from('project_members').select('role').eq('project_id',projectId).eq('user_id',userId).maybeSingle(); if(alive)setProjectRole(data?.role||'') } role(); return ()=>{alive=false} },[projectId,userId])
  const activeProject = projects.find(p => p.id === projectId)

  async function loadRows() {
    if (!projectId || projectId === 'all') { setRows([]); return }
    setLoadingRows(true); setError('')
    let q = supabase.from('dpr_entries').select('*').eq('project_id', projectId).order('work_date', { ascending: false }).limit(500)
    if (department !== 'all') q = q.eq('department', department)
    const { data, error: e } = await q
    if (e) setError(e.message); else setRows(data || [])
    setLoadingRows(false)
  }
  useEffect(() => { loadRows() }, [projectId, department])

  function startEdit(row) {
    setEditing(row.id)
    setForm({ work_date: row.work_date, department: row.department, pg: row.pg, ma: row.ma, du: row.du, description: row.description, quantity: String(row.quantity), unit_weight: String(row.unit_weight), pre_assembly: String(row.pre_assembly), placement: String(row.placement), alignment: String(row.alignment), bolting: String(row.bolting), remarks: row.remarks || '' })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  async function save(e) {
    e.preventDefault()
    if (!projectId || projectId === 'all') return setError('Pehle ek project select karein.')
    setSaving(true); setError(''); setNotice('')
    const payload = { project_id: projectId, ...form, quantity: Number(form.quantity || 0), unit_weight: Number(form.unit_weight || 0), pre_assembly: Number(form.pre_assembly || 0), placement: Number(form.placement || 0), alignment: Number(form.alignment || 0), bolting: Number(form.bolting || 0), created_by: userId }
    delete payload.total_weight
    let result
    if (editing) result = await supabase.from('dpr_entries').update(payload).eq('id', editing)
    else result = await supabase.from('dpr_entries').insert(payload)
    if (result.error) setError(result.error.message)
    else { setNotice(editing ? 'DPR entry update ho gayi.' : 'DPR entry save ho gayi.'); setForm(blank()); setEditing(null); await loadRows() }
    setSaving(false)
  }
  async function changeStatus(row, status) {
    setError(''); setNotice('')
    const { error: e } = await supabase.from('dpr_entries').update({ status }).eq('id', row.id)
    if (e) setError(e.message); else { setNotice('DPR status update ho gaya.'); await loadRows() }
  }
  async function removeRow(row) {
    if (!window.confirm('Is DPR entry ko delete karna hai?')) return
    const { error: e } = await supabase.from('dpr_entries').delete().eq('id', row.id)
    if (e) setError(e.message); else { setNotice('DPR entry delete ho gayi.'); await loadRows() }
  }
  const totalWeight = (Number(form.quantity || 0) * Number(form.unit_weight || 0)).toFixed(3)
  const totalQty = rows.reduce((a, r) => a + Number(r.quantity || 0), 0)
  const totalWt = rows.reduce((a, r) => a + Number(r.total_weight || 0), 0)
  const field = (key, label, type='text', required=false) => <label>{label}{' *' && required}<input type={type} required={required} step={type==='number'?'0.001':undefined} min={type==='number'?'0':undefined} value={form[key]} onChange={e=>setForm({...form,[key]:e.target.value})}/></label>
  return <div className="dpr-module">
    <div className="welcome-row"><div><div className="eyebrow"><span/> CONSTRUCTION DAILY PROGRESS</div><h1>DPR Management</h1><p className="subheading">{activeProject ? activeProject.project_code+' · '+activeProject.name : 'Select a project to manage DPR entries.'}</p></div></div>
    {notice && <div className="user-success"><CheckCircle2 size={16}/>{notice}</div>}
    {error && <div className="form-error">{error}</div>}
    {projectId === 'all' ? <div className="empty-state"><Building2 size={25}/><b>Project select karein</b><span>Upar project selector se ek project choose karein, tab DPR entry kar sakenge.</span></div> : <>
      <form className="panel dpr-form" onSubmit={save}>
        <div className="panel-head"><div><h2>{editing ? 'Edit DPR Entry' : 'Add Daily Progress Entry'}</h2><p>Example: PG 35 · MA 01 · DU 02 · Qty 10 × Unit Weight 125 kg = 1,250 kg</p></div><span className="count-pill">LIVE ENTRY</span></div>
        <div className="form-grid dpr-fields">
          {field('work_date','Work Date','date',true)}
          <label>Department *<select required value={form.department} onChange={e=>setForm({...form,department:e.target.value})}>{departments.map(d=><option key={d}>{d}</option>)}</select></label>
          {field('pg','PG','text',true)}{field('ma','MA','text',true)}{field('du','DU','text',true)}
          {field('description','Description','text',true)}{field('quantity','Total Quantity','number',true)}{field('unit_weight','Unit Weight (kg)','number',true)}
          <label>Total Weight (kg)<input readOnly value={totalWeight}/></label>
          {field('pre_assembly','Pre-Assembly Qty','number')}{field('placement','Placement Qty','number')}{field('alignment','Alignment Qty','number')}{field('bolting','Bolting Qty','number')}
          <label>Remarks<textarea value={form.remarks} onChange={e=>setForm({...form,remarks:e.target.value})}/></label>
        </div>
        <div className="modal-actions"><button type="button" className="cancel-btn" onClick={()=>{setForm(blank());setEditing(null)}}>Clear</button><button className="gold-btn" disabled={saving}>{saving?'Saving…':editing?'Update DPR':'Save DPR'}</button></div>
      </form>
      <div className="dpr-toolbar"><label>Department <select value={department} onChange={e=>setDepartment(e.target.value)}><option value="all">All Departments</option>{departments.map(d=><option key={d}>{d}</option>)}</select></label><div className="dpr-summary"><span>{rows.length} Entries</span><span>{totalQty.toLocaleString()} Qty</span><span>{totalWt.toLocaleString(undefined,{maximumFractionDigits:3})} kg</span></div></div>
      <div className="user-table-wrap"><table className="user-table dpr-table"><thead><tr><th>Date</th><th>Department</th><th>PG/MA/DU</th><th>Description</th><th>Qty</th><th>Unit Wt.</th><th>Total Wt.</th><th>Pre-Assembly</th><th>Placement</th><th>Alignment</th><th>Bolting</th><th>Status</th><th>Actions</th></tr></thead><tbody>{rows.map(r=><tr key={r.id}><td>{new Date(r.work_date+'T00:00:00').toLocaleDateString('en-GB')}</td><td>{r.department}</td><td>{r.pg}/{r.ma}/{r.du}</td><td>{r.description}<small>{r.remarks}</small></td><td>{Number(r.quantity).toLocaleString()}</td><td>{Number(r.unit_weight).toLocaleString()}</td><td><b>{Number(r.total_weight).toLocaleString()}</b></td><td>{r.pre_assembly}</td><td>{r.placement}</td><td>{r.alignment}</td><td>{r.bolting}</td><td><span className={r.status==='approved'?'user-active':'user-inactive'}>{r.status}</span></td><td><div className="dpr-actions">{(r.status==='draft'||r.status==='revision_required') && <button onClick={()=>startEdit(r)}>Edit</button>}{r.status==='draft' && <button onClick={()=>changeStatus(r,'submitted')}>Submit</button>}{isAdmin && r.status==='submitted' && <><button onClick={()=>changeStatus(r,'approved')}>Approve</button><button onClick={()=>changeStatus(r,'revision_required')}>Return</button></>}{isAdmin && <button onClick={()=>removeRow(r)}>Delete</button>}</div></td></tr>)}</tbody></table>{loadingRows ? <div className="empty-inline">Loading DPR records…</div> : rows.length===0 ? <div className="empty-inline">Is project / department ke liye abhi DPR entry nahi hai.</div> : null}</div>
    </>}
  </div>
}


function OperationsModule({ label, projectId, projects, profile, userId }) {
 const config = operationalModules[label]
 const [records,setRecords] = useState([])
 const [form,setForm] = useState({record_date:new Date().toLocaleDateString('en-CA'),status:'open'})
 const [editing,setEditing] = useState(null)
 const [error,setError] = useState('')
 const [notice,setNotice] = useState('')
 const [busy,setBusy] = useState(false)
 const [loading,setLoading] = useState(false)
 const [filter,setFilter] = useState('')
 const [projectRole,setProjectRole] = useState('')
 const admin = profile.global_role==='super_admin' || projectRole==='admin'
 useEffect(()=>{let alive=true;async function role(){if(!projectId||projectId==='all'){setProjectRole('');return}const {data}=await supabase.from('project_members').select('role').eq('project_id',projectId).eq('user_id',userId).maybeSingle();if(alive)setProjectRole(data?.role||'')}role();return()=>{alive=false}},[projectId,userId])
 const project = projects.find(p=>p.id===projectId)
 const isReport = label==='Reports & Analytics'
 async function load() {
  if(!projectId || projectId==='all'){setRecords([]);return}
  setLoading(true);setError('')
  let q=supabase.from('project_records').select('*').eq('project_id',projectId).order('record_date',{ascending:false}).limit(1000)
  if(!isReport) q=q.eq('module_key',config.key)
  const {data,error:e}=await q
  if(e)setError(e.message);else setRecords(data||[])
  setLoading(false)
 }
 useEffect(()=>{load()},[projectId,label])
 function reset(){setForm({record_date:new Date().toLocaleDateString('en-CA'),status:'open',details:{}});setEditing(null)}
 function edit(r){setEditing(r.id);setForm({title:r.title,reference_no:r.reference_no||'',record_date:r.record_date,status:r.status,amount:r.amount??'',quantity:r.quantity??'',unit:r.unit||'',details:r.details||{}});window.scrollTo({top:0,behavior:'smooth'})}
 function setDetail(k,v){setForm(x=>({...x,details:{...(x.details||{}),[k]:v}}))}
 async function save(e){
  e.preventDefault();if(!projectId||projectId==='all')return setError('Pehle ek project select karein.')
  setBusy(true);setError('');setNotice('')
  const detailTitle=form.details?.activity||form.details?.item_name||form.details?.drawing_no||form.details?.employee_name||form.details?.equipment_name||form.details?.vendor_name||form.details?.customer_name||form.details?.inspection_no||form.details?.safety_ref||label
  const payload={project_id:projectId,module_key:config.key,title:form.title||detailTitle,reference_no:form.reference_no||null,record_date:form.record_date||new Date().toLocaleDateString('en-CA'),amount:form.amount===''||form.amount===undefined?null:Number(form.amount),quantity:form.quantity===''||form.quantity===undefined?null:Number(form.quantity),unit:form.unit||null,status:form.status||'open',details:form.details||{},created_by:userId}
  const result=editing?await supabase.from('project_records').update(payload).eq('id',editing):await supabase.from('project_records').insert(payload)
  if(result.error)setError(result.error.message);else{setNotice(editing?'Record update ho gaya.':'Record save ho gaya.');reset();await load()}
  setBusy(false)
 }
 async function remove(r){if(!window.confirm('Is record ko delete karna hai?'))return;const {error:e}=await supabase.from('project_records').delete().eq('id',r.id);if(e)setError(e.message);else{setNotice('Record delete ho gaya.');load()}}
 function exportCsv(){
  const rows=records.map(r=>({Date:r.record_date,Title:r.title,Reference:r.reference_no,Amount:r.amount,Quantity:r.quantity,Status:r.status,...r.details}))
  const keys=[...new Set(rows.flatMap(x=>Object.keys(x)))]
  const csv=[keys.join(','),...rows.map(x=>keys.map(k=>'"'+String(x[k]??'').replaceAll('"','""')+'"').join(','))].join('\n')
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8;'}));const a=document.createElement('a');a.href=url;a.download=label.replaceAll(' ','_')+'.csv';a.click();URL.revokeObjectURL(url)
 }
 const filtered=records.filter(r=>(r.title+' '+(r.reference_no||'')+' '+r.status+' '+JSON.stringify(r.details)).toLowerCase().includes(filter.toLowerCase()))
 const totalAmount=records.reduce((a,r)=>a+Number(r.amount||0),0)
 const input=(key,name,type='text')=><label>{name}<input type={type} step={type==='number'?'0.01':undefined} value={form.details?.[key]??''} onChange={e=>setDetail(key,e.target.value)}/></label>
 const special=(key,name,opts)=><label>{name}<select value={form.details?.[key]||''} onChange={e=>setDetail(key,e.target.value)}><option value="">Select</option>{opts.map(o=><option key={o}>{o}</option>)}</select></label>
 if(isReport)return <><div className="welcome-row"><div><div className="eyebrow"><span/> MANAGEMENT REPORTING</div><h1>Reports & Analytics</h1><p className="subheading">{project?.name||'Select a project'} · Consolidated module summary</p></div><button className="gold-btn" onClick={exportCsv}>Export CSV</button></div>{projectId==='all'?<div className="empty-state"><b>Project select karein</b><span>Reports ek project ke data par banengi.</span></div>:<><div className="stats-grid"><div className="stat-card"><div className="stat-top"><span>Total Records</span></div><div className="stat-value">{records.length}</div></div><div className="stat-card"><div className="stat-top"><span>Financial Entries</span></div><div className="stat-value">₹{totalAmount.toLocaleString('en-IN')}</div></div><div className="stat-card"><div className="stat-top"><span>Open Items</span></div><div className="stat-value">{records.filter(r=>!['closed','paid','approved','completed'].includes(r.status)).length}</div></div></div><div className="user-table-wrap"><table className="user-table"><thead><tr><th>Module</th><th>Records</th><th>Amount (₹)</th><th>Open</th></tr></thead><tbody>{Object.values(operationalModules).map(m=>{const a=records.filter(r=>r.module_key===m.key);return <tr key={m.key}><td>{m.heading}</td><td>{a.length}</td><td>{a.reduce((n,r)=>n+Number(r.amount||0),0).toLocaleString('en-IN')}</td><td>{a.filter(r=>!['closed','paid','approved','completed'].includes(r.status)).length}</td></tr>})}</tbody></table></div></>}</>
 return <div className="operations-module">
  <div className="welcome-row"><div><div className="eyebrow"><span/> PROJECT OPERATIONS</div><h1>{config.heading}</h1><p className="subheading">{project?.project_code||'No project'} · {config.description}</p></div><div className="welcome-actions"><button className="gold-btn" onClick={exportCsv}>Export CSV</button><button className="cancel-btn" onClick={()=>window.print()}>Print</button></div></div>
  {notice&&<div className="user-success"><CheckCircle2 size={16}/>{notice}</div>}{error&&<div className="form-error">{error}</div>}
  {projectId==='all'?<div className="empty-state"><Building2 size={25}/><b>Project select karein</b><span>Upar project selector se ek project choose karein.</span></div>:<>
   <form className="panel dpr-form" onSubmit={save}><div className="panel-head"><div><h2>{editing?'Edit Record':'Add New Record'}</h2><p>Example: fields mein sample details bharein, phir Save Record karein.</p></div><span className="count-pill">PROJECT RECORD</span></div>
    <div className="form-grid dpr-fields">
     <label>Record Date *<input type="date" required value={form.record_date||''} onChange={e=>setForm(x=>({...x,record_date:e.target.value}))}/></label>
     <label>Record Title *<input required value={form.title||''} onChange={e=>setForm(x=>({...x,title:e.target.value}))} placeholder="Enter title / main description"/></label>
     <label>Reference No.<input value={form.reference_no||''} onChange={e=>setForm(x=>({...x,reference_no:e.target.value}))} placeholder="e.g. RA-01 / DWG-001"/></label>
     {config.fields.map(([key,name,type])=>type==='select'?special(key,name,departmentOptions):type==='select-attendance'?special(key,name,['Present','Absent','Half Day','Weekly Off','Leave']):type==='select-movement'?special(key,name,['Receipt','Issue','Return','Transfer']):type==='select-condition'?special(key,name,['Working','Under Maintenance','Breakdown','Standby']):type==='select-result'?special(key,name,['Accepted','Rejected','Conditional','Pending']):type==='select-severity'?special(key,name,['Low','Medium','High','Critical']):input(key,name,type))}
     <label>Status<select value={form.status||'open'} onChange={e=>setForm(x=>({...x,status:e.target.value}))}><option value="open">Open</option><option value="in_progress">In Progress</option><option value="submitted">Submitted</option><option value="approved">Approved</option><option value="completed">Completed</option><option value="closed">Closed</option><option value="paid">Paid</option></select></label>
     {['Vendor Billing','Customer Billing'].includes(label)&&<><label>Bill Amount (₹)<input type="number" min="0" step="0.01" value={form.amount??''} onChange={e=>setForm(x=>({...x,amount:e.target.value}))}/></label><label>Quantity<input type="number" min="0" step="0.001" value={form.quantity??''} onChange={e=>setForm(x=>({...x,quantity:e.target.value}))}/></label><label>Unit<input value={form.unit||''} onChange={e=>setForm(x=>({...x,unit:e.target.value}))}/></label></>}
    </div><div className="modal-actions"><button type="button" className="cancel-btn" onClick={reset}>Clear</button><button className="gold-btn" disabled={busy}>{busy?'Saving…':editing?'Update Record':'Save Record'}</button></div>
   </form>
   <div className="dpr-toolbar"><label>Search <input value={filter} onChange={e=>setFilter(e.target.value)} placeholder="Search records..." /></label><div className="dpr-summary"><span>{records.length} Records</span><span>₹{totalAmount.toLocaleString('en-IN')}</span></div></div>
   <div className="user-table-wrap"><table className="user-table"><thead><tr><th>Date</th><th>Title / Ref</th><th>Details</th><th>Amount</th><th>Status</th><th>Actions</th></tr></thead><tbody>{filtered.map(r=><tr key={r.id}><td>{r.record_date}</td><td><b>{r.title}</b><small>{r.reference_no||''}</small></td><td>{Object.entries(r.details||{}).map(([k,v])=><div key={k}><small>{k.replaceAll('_',' ')}: {String(v)}</small></div>)}</td><td>{r.amount?'₹'+Number(r.amount).toLocaleString('en-IN'):'—'}</td><td><span className={['approved','paid','completed','closed'].includes(r.status)?'user-active':'user-inactive'}>{r.status}</span></td><td><div className="dpr-actions"><button onClick={()=>edit(r)}>Edit</button>{admin&&<button onClick={()=>remove(r)}>Delete</button>}</div></td></tr>)}</tbody></table>{loading?<div className="empty-inline">Loading records…</div>:filtered.length===0?<div className="empty-inline">Abhi koi record nahi hai. Upar form se entry add karein.</div>:null}</div>
  </>}
 </div>
}

function App() {
  const [sessionUser, setSessionUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [projects, setProjects] = useState([])
  const [approvals, setApprovals] = useState([])
  const [active, setActive] = useState('Overview')
  const [projectId, setProjectId] = useState('all')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [showUserCreate, setShowUserCreate] = useState(false)
  const [users, setUsers] = useState([])
  const [creatingUser, setCreatingUser] = useState(false)
  const [userNotice, setUserNotice] = useState('')
  const [userError, setUserError] = useState('')
  const [userAssignments, setUserAssignments] = useState({})
  const [userForm, setUserForm] = useState({ full_name: '', email: '', phone: '', project_id: '', role: 'engineer' })
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({ project_code: '', name: '', client_name: '', site_location: '', capacity_mw: '' })

  useEffect(() => {
    if (!supabase) { setLoading(false); return }
    supabase.auth.getSession().then(({ data }) => setSessionUser(data.session?.user ?? null)).finally(() => setLoading(false))
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => setSessionUser(session?.user ?? null))
    return () => listener.subscription.unsubscribe()
  }, [])

  async function loadWorkspace(user) {
    setLoading(true); setError('')
    const [p, pr, ap, us] = await Promise.all([
      supabase.from('profiles').select('id,full_name,global_role,is_active').eq('id', user.id).single(),
      supabase.from('projects').select('id,project_code,name,client_name,site_location,capacity_mw,status,planned_end_date').order('created_at', { ascending: false }),
      supabase.from('approval_requests').select('id,module_key,status,submitted_at,project_id').in('status', ['pending','under_review']).order('submitted_at', { ascending: false }).limit(8),
      supabase.from('profiles').select('id,full_name,phone,is_active,global_role,created_at').order('created_at', { ascending: false })
    ])
    if (p.error) setError('Profile access: ' + p.error.message)
    else if (!p.data.is_active) { await supabase.auth.signOut(); setError('This account is inactive. Contact your administrator.'); setLoading(false); return }
    setProfile(p.data || null)
    setProjects(pr.data || [])
    setApprovals(ap.data || [])
    setUsers(p.data.global_role === 'super_admin' ? (us.data || []) : [])
    if (pr.error && !p.error) setError('Project access: ' + pr.error.message)
    setLoading(false)
  }

  useEffect(() => {
    if (sessionUser && supabase) loadWorkspace(sessionUser)
    else { setProfile(null); setProjects([]); setApprovals([]) }
  }, [sessionUser?.id])

  async function signOut() { await supabase.auth.signOut(); setSessionUser(null); setProfile(null) }

  async function createProject(e) {
    e.preventDefault(); setCreating(true); setError('')
    try {
      const { data: company, error: companyError } = await supabase.from('companies').select('id').limit(1).single()
      if (companyError) throw companyError
      const payload = { ...form, company_id: company.id, created_by: sessionUser.id, capacity_mw: form.capacity_mw ? Number(form.capacity_mw) : null }
      const { data: project, error: projectError } = await supabase.from('projects').insert(payload).select().single()
      if (projectError) throw projectError
      const { error: memberError } = await supabase.from('project_members').insert({ project_id: project.id, user_id: sessionUser.id, role: 'admin', is_active: true })
      if (memberError) throw memberError
      const { error: deptError } = await supabase.from('project_departments').insert(departments.map(name => ({ project_id: project.id, name })))
      if (deptError) throw deptError
      setShowCreate(false); setForm({ project_code: '', name: '', client_name: '', site_location: '', capacity_mw: '' })
      await loadWorkspace(sessionUser); setProjectId(project.id)
    } catch (err) { setError(err.message || 'Project create nahi ho paya.') }
    finally { setCreating(false) }
  }

  async function createUser(e) {
    e.preventDefault(); setCreatingUser(true); setUserError(''); setUserNotice('')
    try {
      const { data, error: inviteError } = await supabase.functions.invoke('admin-create-user', { body: userForm })
      if (inviteError) throw new Error(inviteError.message || 'User invitation failed.')
      if (data?.error) throw new Error(data.error)
      setUserNotice(`Invitation sent to ${userForm.email}. User must accept the email invitation to set a password.`)
      setUserForm({ full_name: '', email: '', phone: '', project_id: '', role: 'engineer' })
      setShowUserCreate(false)
      await loadWorkspace(sessionUser)
    } catch (err) { setUserError(err.message || 'User create nahi ho paya.') }
    finally { setCreatingUser(false) }
  }

  async function approveUser(user) {
    const assignment = userAssignments[user.id] || { project_id: projects[0]?.id || '', role: 'engineer' }
    if (!assignment.project_id) { setUserError('Pehle project create karein, phir employee approve karein.'); return }
    setUserError(''); setUserNotice('')
    try {
      const { data, error: approvalError } = await supabase.functions.invoke('admin-approve-user', {
        body: { user_id: user.id, project_id: assignment.project_id, role: assignment.role }
      })
      if (approvalError) throw new Error(approvalError.message || 'Approval request failed.')
      if (data?.error) throw new Error(data.error)
      setUserNotice(`${user.full_name} approved and assigned to project.`)
      await loadWorkspace(sessionUser)
    } catch (err) { setUserError(err.message || 'Approval nahi ho paya.') }
  }

  const selectedProjects = useMemo(() => projectId === 'all' ? projects : projects.filter(p => p.id === projectId), [projects, projectId])
  const selectedApprovals = useMemo(() => projectId === 'all' ? approvals : approvals.filter(a => a.project_id === projectId), [approvals, projectId])
  const activeProject = projects.find(p => p.id === projectId)
  const filteredProjects = selectedProjects.filter(p => (p.name + ' ' + p.project_code + ' ' + (p.site_location || '')).toLowerCase().includes(search.toLowerCase()))

  if (!isSupabaseConfigured) return <Login onLogin={setSessionUser}/>
  if (loading && !sessionUser) return <div className="loading-screen">Loading secure workspace…</div>
  if (!sessionUser) return <Login onLogin={setSessionUser}/>
  if (loading || !profile) return <div className="loading-screen">{error || 'Loading your ERP permissions…'}</div>

  return <div className="app-shell">
    <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
      <div className="brand"><div className="brand-mark"><Blocks size={22}/></div><div><b>PE ERECTORS</b><span>PROJECT SYSTEMS</span></div><button className="mobile-close" onClick={()=>setSidebarOpen(false)}><X size={18}/></button></div>
      <div className="workspace-label">MANAGEMENT CONSOLE</div>
      {navGroups.map(group=><div className="nav-group" key={group.label}><div className="nav-heading">{group.label}</div>{group.items.map(([label,Icon])=><button key={label} className={`nav-link ${active===label?'active':''}`} onClick={()=>{setActive(label);setSidebarOpen(false)}}><Icon size={17}/><span>{label}</span></button>)}</div>)}
      <div className="sidebar-bottom"><div className="secure-card"><ShieldCheck size={17}/><div><b>Secure workspace</b><span>Role-based access enabled</span></div></div>{profile.global_role==='super_admin' && <button className={`nav-link ${active==='Admin & User Management'?'active':''}`} onClick={()=>setActive('Admin & User Management')}><Users size={17}/><span>Admin & User Management</span></button>}<div className="version">BOILER ERP <span>v0.2.0</span></div></div>
    </aside>
    {sidebarOpen && <button className="scrim" onClick={()=>setSidebarOpen(false)} aria-label="Close menu"/>}
    <main className="main">
      <header className="topbar"><div className="top-left"><button className="menu-btn" onClick={()=>setSidebarOpen(true)}><Menu size={20}/></button><div className="breadcrumb">Workspace <span>/</span> <b>{active}</b></div></div><div className="top-actions"><label className="searchbox"><Search size={16}/><input placeholder="Search projects…" value={search} onChange={e=>setSearch(e.target.value)}/></label><div className="profile"><span className="avatar">{(profile.full_name || 'A').slice(0,1).toUpperCase()}</span><span className="profile-copy"><b>{profile.full_name}</b><small>{profile.global_role === 'super_admin' ? 'Super Admin' : 'Employee'}</small></span><button className="icon-btn" title="Sign out" onClick={signOut}><LogOut size={17}/></button></div></div></header>
      <div className="content">
        {active === 'DPR Management' ? <DPRModule projectId={projectId} projects={projects} profile={profile} userId={sessionUser.id}/> : (operationalModules[active] || active === 'Reports & Analytics') ? <OperationsModule label={active} projectId={projectId} projects={projects} profile={profile} userId={sessionUser.id}/> : active === 'Admin & User Management' && profile.global_role === 'super_admin' ? <>
          {userNotice && <div className="user-success"><CheckCircle2 size={16}/>{userNotice}</div>}
          <div className="welcome-row"><div><div className="eyebrow"><span/> ADMINISTRATION</div><h1>User Management</h1><p className="subheading">Review self-registered employees, approve them and assign project access.</p></div><div className="welcome-actions"><button className="gold-btn" onClick={()=>{setUserError('');setUserNotice('');setShowUserCreate(true)}}><Plus size={16}/> New User</button></div></div>
          {userError && <div className="form-error">{userError}</div>}
          <div className="section-line"><span>EMPLOYEE DIRECTORY & APPROVALS</span><small>{users.length} account(s)</small></div>
          <div className="user-table-wrap"><table className="user-table"><thead><tr><th>Employee</th><th>Access</th><th>Status</th><th>Joined</th><th>Approval / Project</th></tr></thead><tbody>{users.map(u=><tr key={u.id}><td><b>{u.full_name}</b><small>{u.phone || 'Phone not added'}</small></td><td>{u.global_role === 'super_admin' ? 'Super Admin' : 'Employee'}</td><td><span className={u.is_active?'user-active':'user-inactive'}>{u.is_active?'Active':'Pending approval'}</span></td><td>{new Date(u.created_at).toLocaleDateString()}</td><td>{u.global_role!=='super_admin' && !u.is_active ? <div className="approval-controls"><select value={(userAssignments[u.id]?.project_id) || projects[0]?.id || ''} onChange={e=>setUserAssignments({...userAssignments,[u.id]:{...(userAssignments[u.id]||{role:'engineer'}),project_id:e.target.value}})}><option value="">Select project</option>{projects.map(p=><option key={p.id} value={p.id}>{p.project_code} · {p.name}</option>)}</select><select value={userAssignments[u.id]?.role || 'engineer'} onChange={e=>setUserAssignments({...userAssignments,[u.id]:{...(userAssignments[u.id]||{project_id:projects[0]?.id||''}),role:e.target.value}})}><option value="engineer">Engineer</option><option value="viewer">Viewer</option><option value="admin">Project Admin</option></select><button className="gold-btn" disabled={!projects.length} onClick={()=>approveUser(u)}>Approve</button></div> : '—'}</td></tr>)}</tbody></table>{users.length===0 && <div className="empty-inline">No employee accounts registered yet.</div>}</div>
        </> : <>
        {error && <div className="setup-notice"><span className="notice-icon">!</span><div><b>Workspace notice</b><p>{error}</p></div></div>}
        <div className="welcome-row"><div><div className="eyebrow"><span/> PROJECT CONTROL CENTRE</div><h1>{active==='Overview'?'Master Dashboard':active}</h1><p className="subheading">Welcome, {profile.full_name}. Live data from your ERP workspace.</p></div><div className="welcome-actions"><label className="select-wrap"><Building2 size={16}/><select value={projectId} onChange={e=>setProjectId(e.target.value)}><option value="all">All Projects</option>{projects.map(p=><option key={p.id} value={p.id}>{p.project_code} · {p.name}</option>)}</select><ChevronDown size={14}/></label>{profile.global_role==='super_admin' && <><button className="gold-btn" onClick={()=>{setUserError('');setUserNotice('');setShowUserCreate(true)}}><Users size={16}/> New User</button><button className="gold-btn" onClick={()=>setShowCreate(true)}><Plus size={16}/> New Project</button></>}</div></div>
        <div className="section-line"><span>LIVE EXECUTIVE OVERVIEW</span><small>{selectedProjects.length} project(s) in view</small></div>
        <div className="stats-grid"><div className="stat-card"><div className="stat-top"><span>Projects in View</span><div className="stat-icon"><Building2 size={18}/></div></div><div className="stat-value">{selectedProjects.length}</div><div className="stat-bottom"><span>From project database</span></div></div><div className="stat-card"><div className="stat-top"><span>Active Projects</span><div className="stat-icon"><HardHat size={18}/></div></div><div className="stat-value">{selectedProjects.filter(p=>p.status==='active').length}</div><div className="stat-bottom"><span>Currently active</span></div></div><div className="stat-card"><div className="stat-top"><span>Pending Approvals</span><div className="stat-icon"><Clock3 size={18}/></div></div><div className="stat-value">{selectedApprovals.filter(a=>a.status==='pending').length}</div><div className="stat-bottom"><span>Awaiting action</span></div></div><div className="stat-card"><div className="stat-top"><span>Under Review</span><div className="stat-icon"><ClipboardCheck size={18}/></div></div><div className="stat-value">{selectedApprovals.filter(a=>a.status==='under_review').length}</div><div className="stat-bottom"><span>Currently being reviewed</span></div></div></div>
        <div className="section-line section-gap"><span>PROJECT PORTFOLIO</span>{profile.global_role==='super_admin' && <button className="text-btn" onClick={()=>setShowCreate(true)}>Create project <ArrowUpRight size={14}/></button>}</div>
        <div className="project-grid">{filteredProjects.map(p=><div className="project-card" key={p.id}><div className="project-top"><span className="project-icon"><HardHat size={19}/></span><span className="status-pill"><i/> {p.status.replace('_',' ').toUpperCase()}</span></div><h3>{p.name}</h3><p>{p.project_code} · {p.site_location || p.client_name || 'Project location not set'}</p><div className="project-foot"><span><Building2 size={14}/> {p.client_name || 'Client not set'}</span><span>{p.capacity_mw ? p.capacity_mw+' MW' : 'Capacity —'}</span></div><button className="panel-link" onClick={()=>{setProjectId(p.id);setActive('Overview')}}>Open project workspace <ArrowUpRight size={14}/></button></div>)}{filteredProjects.length===0 && <div className="empty-state"><Building2 size={25}/><b>No projects to display</b><span>{profile.global_role==='super_admin'?'Create the first project workspace to begin.':'You have not been assigned to a project yet.'}</span></div>}</div>
        <div className="lower-grid"><section className="panel"><div className="panel-head"><div><h2>Approval Centre</h2><p>Live requests awaiting action</p></div><span className="count-pill">{selectedApprovals.length} ITEMS</span></div>{selectedApprovals.length ? selectedApprovals.map(a=><div className="approval-row" key={a.id}><div className="approval-symbol"><ClipboardCheck size={17}/></div><div className="approval-info"><b>{a.module_key.replaceAll('_',' ')}</b><span>{projects.find(p=>p.id===a.project_id)?.name || 'Project'}</span><small>{new Date(a.submitted_at).toLocaleString()}</small></div><span className="approval-status pending">{a.status.replace('_',' ')}</span></div>) : <div className="empty-inline">No pending approvals.</div>}</section><section className="panel"><div className="panel-head"><div><h2>ERP Modules</h2><p>Module access is being enabled in phases</p></div><span className="count-pill">14 MODULES</span></div><div className="module-note"><CheckCircle2 size={17}/><div><b>Secure login connected</b><span>Projects, profile and approval summary are now loaded from Supabase. Construction and billing modules will be connected next.</span></div></div><div className="module-note"><ShieldCheck size={17}/><div><b>Approval workflow foundation</b><span>Project membership and role-based database policies are in place.</span></div></div></section></div>
        <footer><span>© 2026 P.E. Erectors Pvt. Ltd. · Boiler Erection ERP</span><span><ShieldCheck size={13}/> Authenticated workspace</span></footer>
        </>}
      </div>
    </main>
    {showUserCreate && <div className="modal-backdrop"><form className="project-modal" onSubmit={createUser}><div className="modal-head"><div><b>Invite new employee</b><small>An invitation email will be sent so the employee can set their own password.</small></div><button type="button" className="icon-btn" onClick={()=>setShowUserCreate(false)}><X size={18}/></button></div><div className="form-grid"><label>Full name *<input required value={userForm.full_name} onChange={e=>setUserForm({...userForm,full_name:e.target.value})} placeholder="Employee name"/></label><label>Email address *<input required type="email" value={userForm.email} onChange={e=>setUserForm({...userForm,email:e.target.value.trim()})} placeholder="employee@company.com"/></label><label>Phone<input value={userForm.phone} onChange={e=>setUserForm({...userForm,phone:e.target.value})} placeholder="Mobile number"/></label><label>Project *<select required value={userForm.project_id} onChange={e=>setUserForm({...userForm,project_id:e.target.value})}><option value="">Select project</option>{projects.map(p=><option key={p.id} value={p.id}>{p.project_code} · {p.name}</option>)}</select></label><label>Project role *<select value={userForm.role} onChange={e=>setUserForm({...userForm,role:e.target.value})}><option value="engineer">Engineer</option><option value="viewer">Viewer</option><option value="admin">Project Admin</option></select></label></div><div className="modal-actions"><button type="button" className="cancel-btn" onClick={()=>setShowUserCreate(false)}>Cancel</button><button className="gold-btn" disabled={creatingUser || projects.length===0}>{creatingUser?'Sending invitation…':'Send invitation'}</button></div>{projects.length===0 && <p className="modal-hint">Create a project first, then assign the employee to it.</p>}</form></div>}
    {showCreate && <div className="modal-backdrop"><form className="project-modal" onSubmit={createProject}><div className="modal-head"><div><b>Create project workspace</b><small>New project will be assigned to your Super Admin account.</small></div><button type="button" className="icon-btn" onClick={()=>setShowCreate(false)}><X size={18}/></button></div><div className="form-grid"><label>Project code *<input required value={form.project_code} onChange={e=>setForm({...form,project_code:e.target.value.toUpperCase()})} placeholder="e.g. LARA-U3"/></label><label>Project name *<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Boiler Unit 3"/></label><label>Client name<input value={form.client_name} onChange={e=>setForm({...form,client_name:e.target.value})} placeholder="NTPC / BHEL"/></label><label>Site location<input value={form.site_location} onChange={e=>setForm({...form,site_location:e.target.value})} placeholder="Lara, Chhattisgarh"/></label><label>Capacity (MW)<input type="number" min="0" step="0.01" value={form.capacity_mw} onChange={e=>setForm({...form,capacity_mw:e.target.value})} placeholder="800"/></label></div><div className="modal-actions"><button type="button" className="cancel-btn" onClick={()=>setShowCreate(false)}>Cancel</button><button className="gold-btn" disabled={creating}>{creating?'Creating…':'Create project'}</button></div></form></div>}
  </div>
}
export default App
