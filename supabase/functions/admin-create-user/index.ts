import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  try {
    const url = Deno.env.get("SUPABASE_URL") ?? "";
    const secretKeysRaw = Deno.env.get("SUPABASE_SECRET_KEYS");
    let secretFromMap = "";
    if (secretKeysRaw) {
      try {
        const parsed = JSON.parse(secretKeysRaw);
        secretFromMap = parsed.default ?? Object.values(parsed)[0] ?? "";
      } catch { /* use legacy environment variable fallback */ }
    }
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ??
      Deno.env.get("SUPABASE_SECRET_KEY") ?? secretFromMap;
    if (!url || !serviceKey) return json({ error: "Server auth configuration is missing." }, 500);

    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\\s+/i, "");
    if (!token) return json({ error: "Authentication required." }, 401);
    const admin = createClient(url, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: authData, error: authError } = await admin.auth.getUser(token);
    if (authError || !authData.user) return json({ error: "Your session is invalid. Please sign in again." }, 401);
    const actorId = authData.user.id;
    const { data: actor, error: actorError } = await admin.from("profiles")
      .select("global_role,is_active").eq("id", actorId).single();
    if (actorError || actor?.global_role !== "super_admin" || actor?.is_active !== true) {
      return json({ error: "Only an active Super Admin can invite employees." }, 403);
    }

    const body = await req.json();
    const fullName = String(body.full_name ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const employeeCode = String(body.employee_code ?? "").trim();
    const phone = String(body.phone ?? "").trim();
    const projectId = String(body.project_id ?? "").trim();
    const role = String(body.role ?? "engineer").trim();
    if (!fullName || !email || !projectId) return json({ error: "Name, email and project are required." }, 400);
    if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) return json({ error: "Enter a valid email address." }, 400);
    if (!["admin", "engineer", "viewer"].includes(role)) return json({ error: "Invalid project role." }, 400);

    const { data: project, error: projectError } = await admin.from("projects")
      .select("id").eq("id", projectId).maybeSingle();
    if (projectError || !project) return json({ error: "Selected project was not found." }, 404);
    const { data: invited, error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, {
      data: { full_name: fullName },
    });
    if (inviteError || !invited.user) return json({ error: inviteError?.message ?? "Could not send invitation email." }, 400);

    const newUserId = invited.user.id;
    const { error: profileError } = await admin.from("profiles").insert({
      id: newUserId, full_name: fullName, employee_code: employeeCode || null,
      phone: phone || null, is_active: true, global_role: "user",
    });
    if (profileError) {
      await admin.auth.admin.deleteUser(newUserId);
      return json({ error: profileError.message }, 400);
    }
    const { error: memberError } = await admin.from("project_members").insert({
      project_id: projectId, user_id: newUserId, role, is_active: true,
    });
    if (memberError) {
      await admin.from("profiles").delete().eq("id", newUserId);
      await admin.auth.admin.deleteUser(newUserId);
      return json({ error: memberError.message }, 400);
    }
    await admin.from("audit_logs").insert({
      project_id: projectId, actor_id: actorId, action: "user_invited",
      module_key: "user_management", record_table: "profiles", record_id: newUserId,
      details: { email, full_name: fullName, project_role: role, employee_code: employeeCode || null },
    });
    return json({ success: true, user_id: newUserId, email, role }, 201);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Unexpected server error." }, 500);
  }
});