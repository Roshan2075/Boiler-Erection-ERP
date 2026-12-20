import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  try {
    const url = Deno.env.get("SUPABASE_URL") ?? "";
    const secretRaw = Deno.env.get("SUPABASE_SECRET_KEYS");
    let mappedSecret = "";
    if (secretRaw) { try { const parsed = JSON.parse(secretRaw); mappedSecret = parsed.default ?? Object.values(parsed)[0] ?? ""; } catch { /* fallback below */ } }
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? Deno.env.get("SUPABASE_SECRET_KEY") ?? mappedSecret;
    if (!url || !serviceKey) return json({ error: "Server auth configuration is missing." }, 500);
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    if (!token) return json({ error: "Authentication required." }, 401);
    const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data: authData, error: authError } = await admin.auth.getUser(token);
    if (authError || !authData.user) return json({ error: "Your session is invalid. Please sign in again." }, 401);
    const actorId = authData.user.id;
    const { data: actor, error: actorError } = await admin.from("profiles").select("global_role,is_active").eq("id", actorId).single();
    if (actorError || actor?.global_role !== "super_admin" || actor?.is_active !== true) return json({ error: "Only an active Super Admin can approve employees." }, 403);

    const body = await req.json();
    const userId = String(body.user_id ?? "").trim();
    const projectId = String(body.project_id ?? "").trim();
    const role = String(body.role ?? "engineer").trim();
    if (!userId || !projectId) return json({ error: "Employee and project are required." }, 400);
    if (!["admin", "engineer", "viewer"].includes(role)) return json({ error: "Invalid project role." }, 400);

    const { data: target, error: targetError } = await admin.from("profiles").select("id,full_name,global_role,is_active").eq("id", userId).single();
    if (targetError || !target || target.global_role !== "user") return json({ error: "Employee account was not found." }, 404);
    const { data: project, error: projectError } = await admin.from("projects").select("id").eq("id", projectId).maybeSingle();
    if (projectError || !project) return json({ error: "Selected project was not found." }, 404);

    const { data: existingMember, error: memberLookupError } = await admin.from("project_members").select("id").eq("project_id", projectId).eq("user_id", userId).maybeSingle();
    if (memberLookupError) return json({ error: memberLookupError.message }, 400);
    if (existingMember) {
      const { error } = await admin.from("project_members").update({ role, is_active: true }).eq("id", existingMember.id);
      if (error) return json({ error: error.message }, 400);
    } else {
      const { error } = await admin.from("project_members").insert({ project_id: projectId, user_id: userId, role, is_active: true });
      if (error) return json({ error: error.message }, 400);
    }
    const { error: activateError } = await admin.from("profiles").update({ is_active: true }).eq("id", userId);
    if (activateError) return json({ error: activateError.message }, 400);
    await admin.from("audit_logs").insert({
      project_id: projectId, actor_id: actorId, action: "employee_approved",
      module_key: "user_management", record_table: "profiles", record_id: userId,
      details: { full_name: target.full_name, project_role: role }
    });
    return json({ success: true, user_id: userId, project_id: projectId, role });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Unexpected server error." }, 500);
  }
});