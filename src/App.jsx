import { useState } from 'react'
import {
  Activity, ArrowDownRight, ArrowUpRight, Bell, Blocks, BookOpen,
  Building2, CalendarDays, CheckCircle2, ChevronDown, ClipboardCheck,
  ClipboardList, Clock3, FileText, Gauge, HardHat, LayoutDashboard,
  Menu, Package, Search, ShieldCheck, Users, Wallet, X
} from 'lucide-react'
import { isSupabaseConfigured } from './lib/supabase'

const navGroups = [
  { label: 'WORKSPACE', items: [
    ['Overview', LayoutDashboard], ['Projects', Building2], ['DPR Management', ClipboardList],
    ['Project Planning', CalendarDays], ['Drawing Register', FileText]
  ]},
  { label: 'SITE OPERATIONS', items: [
    ['Manpower & Attendance', Users], ['Material Management', Package],
    ['Equipment & Machinery', Gauge], ['Quality Control', ClipboardCheck], ['Safety Management', ShieldCheck]
  ]},
  { label: 'COMMERCIAL', items: [
    ['Vendor Billing', Wallet], ['Customer Billing', BookOpen], ['Reports & Analytics', Activity]
  ]},
]
const stats = [
  { label: 'Active Projects', value: '04', note: 'Across all project sites', icon: Building2, trend: '+1 this month' },
  { label: 'DPR Submitted', value: '128', note: 'This reporting month', icon: ClipboardList, trend: '+12.8%' },
  { label: 'Pending Approvals', value: '18', note: 'Awaiting review', icon: Clock3, trend: 'Needs attention', alert: true },
  { label: 'Workforce Today', value: '246', note: 'Across active sites', icon: Users, trend: '+8.2%' },
]
const approvals = [
  { title: 'Daily Progress Report', project: '2×800 MW Boiler Unit 3', by: 'Site Engineer · Structure', date: '20 Dec 2026', status: 'Pending' },
  { title: 'Vendor RA Bill · RA-018', project: 'Boiler Unit 3 · Lara', by: 'Accounts · P.E. Erectors', date: '20 Dec 2026', status: 'Under Review' },
  { title: 'Drawing Revision · PP-042', project: 'Boiler Unit 4', by: 'Drawing Office', date: '19 Dec 2026', status: 'Pending' },
]
const activities = [
  ['DPR submitted', 'Structure · PG 35 / MA 02', '12 min ago'],
  ['Drawing uploaded', 'Pressure Part · Rev 03', '48 min ago'],
  ['Attendance updated', 'Project Lara · Day shift', '1 hr ago'],
  ['Bill sent for approval', 'Vendor RA-018', '2 hrs ago'],
]
function App() {
  const [active, setActive] = useState('Overview')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [project, setProject] = useState('All Projects')
  const [search, setSearch] = useState('')
  const [showProfile, setShowProfile] = useState(false)
  const [showNotifications, setShowNotifications] = useState(false)

  return <div className="app-shell">
    <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
      <div className="brand"><div className="brand-mark"><Blocks size={22}/></div><div><b>PE ERECTORS</b><span>PROJECT SYSTEMS</span></div><button className="mobile-close" onClick={() => setSidebarOpen(false)}><X size={18}/></button></div>
      <div className="workspace-label">MANAGEMENT CONSOLE</div>
      {navGroups.map(group => <div className="nav-group" key={group.label}><div className="nav-heading">{group.label}</div>{group.items.map(([label, Icon]) => <button key={label} className={`nav-link ${active === label ? 'active' : ''}`} onClick={() => { setActive(label); setSidebarOpen(false) }}><Icon size={17}/><span>{label}</span>{label === 'DPR Management' && <i className="nav-dot"/>}</button>)}</div>)}
      <div className="sidebar-bottom"><div className="secure-card"><ShieldCheck size={17}/><div><b>Secure workspace</b><span>Role-based access enabled</span></div></div><button className="nav-link" onClick={() => setActive('Admin & User Management')}><Users size={17}/><span>Admin & User Management</span></button><div className="version">BOILER ERP <span>v0.1.0</span></div></div>
    </aside>
    {sidebarOpen && <button className="scrim" onClick={() => setSidebarOpen(false)} aria-label="Close menu"/>}
    <main className="main">
      <header className="topbar"><div className="top-left"><button className="menu-btn" onClick={() => setSidebarOpen(true)}><Menu size={20}/></button><div className="breadcrumb">Workspace <span>/</span> <b>{active}</b></div></div><div className="top-actions"><label className="searchbox"><Search size={16}/><input placeholder="Search anything..." value={search} onChange={e => setSearch(e.target.value)}/><kbd>⌘ K</kbd></label><div className="relative"><button className="icon-btn" onClick={() => setShowNotifications(!showNotifications)}><Bell size={18}/><i/></button>{showNotifications && <div className="popover"><b>Notifications</b><p>18 items are waiting for approval.</p><small>Latest update · Just now</small></div>}</div><div className="relative"><button className="profile" onClick={() => setShowProfile(!showProfile)}><span className="avatar">AD</span><span className="profile-copy"><b>Administrator</b><small>Super Admin</small></span><ChevronDown size={15}/></button>{showProfile && <div className="popover profile-pop"><b>Administrator</b><p>Super Admin access</p><small>Account settings will be connected with Supabase Auth.</small></div>}</div></div></header>
      <div className="content">
        <div className="welcome-row"><div><div className="eyebrow"><span/> PROJECT CONTROL CENTRE</div><h1>{active === 'Overview' ? 'Master Dashboard' : active}</h1><p className="subheading">Monitor construction progress, site operations and project performance.</p></div><div className="welcome-actions"><label className="select-wrap"><Building2 size={16}/><select value={project} onChange={e => setProject(e.target.value)}><option>All Projects</option><option>2×800 MW Boiler Unit 3</option><option>Boiler Unit 4</option><option>Boiler Unit 5</option></select><ChevronDown size={14}/></label><button className="gold-btn" onClick={() => setActive('DPR Management')}> <ClipboardList size={16}/> New DPR</button></div></div>
        {!isSupabaseConfigured && <div className="setup-notice"><span className="notice-icon"><Activity size={17}/></span><div><b>Database connection pending</b><p>Add the Supabase publishable key to the deployment environment to enable live login and project data. Dashboard figures below are sample preview data.</p></div><span className="preview-tag">PREVIEW</span></div>}
        <div className="section-line"><span>EXECUTIVE OVERVIEW</span><small>Last updated: 20 Dec 2026 · 12:30 PM</small></div>
        <div className="stats-grid">{stats.map(({label,value,note,icon:Icon,trend,alert}) => <div className="stat-card" key={label}><div className="stat-top"><span>{label}</span><div className="stat-icon"><Icon size={18}/></div></div><div className="stat-value">{value}</div><div className="stat-bottom"><span>{note}</span><em className={alert ? 'alert' : ''}>{alert ? <Clock3 size={12}/> : <ArrowUpRight size={12}/>} {trend}</em></div></div>)}</div>
        <div className="section-line section-gap"><span>PROJECT PORTFOLIO</span><button className="text-btn" onClick={() => setActive('Projects')}>View all projects <ArrowUpRight size={14}/></button></div>
        <div className="project-grid"><div className="project-card featured"><div className="project-top"><span className="project-icon"><HardHat size={19}/></span><span className="status-pill"><i/> ACTIVE</span></div><h3>2×800 MW Boiler Unit 3</h3><p>NTPC Lara · Stage II</p><div className="progress-meta"><span>Overall progress</span><b>68%</b></div><div className="progress"><i style={{width:'68%'}}/></div><div className="project-foot"><span><Users size={14}/> 86 workforce</span><span><CalendarDays size={14}/> Target · Mar 2027</span></div></div><div className="project-card"><div className="project-top"><span className="project-icon"><HardHat size={19}/></span><span className="status-pill"><i/> ACTIVE</span></div><h3>Boiler Unit 4</h3><p>Project Site · India</p><div className="progress-meta"><span>Overall progress</span><b>42%</b></div><div className="progress"><i style={{width:'42%'}}/></div><div className="project-foot"><span><Users size={14}/> 64 workforce</span><span><CalendarDays size={14}/> In progress</span></div></div><button className="add-project" onClick={() => setActive('Projects')}><span>+</span><b>Add new project</b><small>Create a project workspace</small></button></div>
        <div className="lower-grid"><section className="panel"><div className="panel-head"><div><h2>Approval Centre</h2><p>Items requiring your attention</p></div><span className="count-pill">03 ITEMS</span></div><div className="approval-list">{approvals.map((item,i) => <div className="approval-row" key={i}><div className="approval-symbol"><ClipboardCheck size={17}/></div><div className="approval-info"><b>{item.title}</b><span>{item.project}</span><small>{item.by} · {item.date}</small></div><span className={`approval-status ${item.status === 'Pending' ? 'pending' : 'review'}`}>{item.status}</span></div>)}</div><button className="panel-link" onClick={() => setActive('Approval Centre')}>Open approval centre <ArrowUpRight size={14}/></button></section><section className="panel"><div className="panel-head"><div><h2>Recent Activity</h2><p>Latest updates across projects</p></div><button className="more-btn">•••</button></div><div className="activity-list">{activities.map(([title,desc,time],i) => <div className="activity-row" key={i}><span className="activity-mark"><CheckCircle2 size={15}/></span><div><b>{title}</b><span>{desc}</span></div><small>{time}</small></div>)}</div><button className="panel-link" onClick={() => setActive('Reports & Analytics')}>View activity log <ArrowUpRight size={14}/></button></section></div>
        <footer><span>© 2026 P.E. Erectors Pvt. Ltd. · Boiler Erection ERP</span><span><ShieldCheck size={13}/> Secure project workspace</span></footer>
      </div>
    </main>
  </div>
}
export default App
