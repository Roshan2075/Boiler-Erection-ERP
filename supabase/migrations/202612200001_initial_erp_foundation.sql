-- Initial ERP foundation: company, profiles, multi-project membership and approvals.
-- All exposed public tables use RLS. Admin membership changes must be performed by trusted server-side code.
create schema if not exists private;

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  legal_name text,
  created_at timestamptz not null default now()
);
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  employee_code text unique,
  phone text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id),
  project_code text not null unique,
  name text not null,
  client_name text,
  site_location text,
  capacity_mw numeric(10,2),
  start_date date,
  planned_end_date date,
  status text not null default 'planning' check (status in ('planning','active','on_hold','completed','archived')),
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.project_members (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('admin','engineer','viewer')),
  is_active boolean not null default true,
  joined_at timestamptz not null default now(),
  unique(project_id,user_id)
);
create table public.project_departments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique(project_id,name)
);
create table public.approval_requests (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  module_key text not null,
  record_table text not null,
  record_id uuid not null,
  submitted_by uuid not null references auth.users(id),
  assigned_to uuid references auth.users(id),
  status text not null default 'pending' check (status in ('pending','under_review','approved','rejected','revision_required','withdrawn')),
  submitted_at timestamptz not null default now(),
  decided_at timestamptz,
  decision_note text,
  created_at timestamptz not null default now()
);
create table public.approval_actions (
  id uuid primary key default gen_random_uuid(),
  approval_request_id uuid not null references public.approval_requests(id) on delete cascade,
  action_by uuid not null references auth.users(id),
  action text not null check (action in ('submitted','claimed','approved','rejected','revision_required','withdrawn')),
  remarks text,
  created_at timestamptz not null default now()
);
create table public.audit_logs (
  id bigint generated always as identity primary key,
  project_id uuid references public.projects(id) on delete set null,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  module_key text,
  record_table text,
  record_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index project_members_user_project_idx on public.project_members(user_id,project_id) where is_active;
create index projects_company_idx on public.projects(company_id);
create index project_departments_project_idx on public.project_departments(project_id);
create index approval_requests_project_status_idx on public.approval_requests(project_id,status,submitted_at desc);
create index approval_requests_assignee_idx on public.approval_requests(assigned_to,status);
create index audit_logs_project_created_idx on public.audit_logs(project_id,created_at desc);

create or replace function private.is_project_member(p_project_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.project_members pm
    where pm.project_id=p_project_id and pm.user_id=(select auth.uid()) and pm.is_active=true);
$$;
create or replace function private.has_project_role(p_project_id uuid,p_roles text[])
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.project_members pm
    where pm.project_id=p_project_id and pm.user_id=(select auth.uid())
      and pm.is_active=true and pm.role=any(p_roles));
$$;
revoke all on schema private from public,anon,authenticated;
grant usage on schema private to authenticated;
revoke all on function private.is_project_member(uuid) from public,anon;
revoke all on function private.has_project_role(uuid,text[]) from public,anon;
grant execute on function private.is_project_member(uuid) to authenticated;
grant execute on function private.has_project_role(uuid,text[]) to authenticated;

alter table public.companies enable row level security;
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.project_departments enable row level security;
alter table public.approval_requests enable row level security;
alter table public.approval_actions enable row level security;
alter table public.audit_logs enable row level security;

create policy profiles_read_self on public.profiles for select to authenticated using (id=(select auth.uid()));
create policy profiles_insert_self on public.profiles for insert to authenticated with check (id=(select auth.uid()));
create policy profiles_update_self on public.profiles for update to authenticated using (id=(select auth.uid())) with check (id=(select auth.uid()));

create policy projects_read_member on public.projects for select to authenticated using ((select private.is_project_member(id)));
create policy projects_update_admin on public.projects for update to authenticated using ((select private.has_project_role(id,array['admin']))) with check ((select private.has_project_role(id,array['admin'])));

create policy project_members_read_self_or_admin on public.project_members for select to authenticated using (user_id=(select auth.uid()) or (select private.has_project_role(project_id,array['admin'])));
create policy project_members_insert_admin on public.project_members for insert to authenticated with check ((select private.has_project_role(project_id,array['admin'])));
create policy project_members_update_admin on public.project_members for update to authenticated using ((select private.has_project_role(project_id,array['admin']))) with check ((select private.has_project_role(project_id,array['admin'])));

create policy departments_read_member on public.project_departments for select to authenticated using ((select private.is_project_member(project_id)));
create policy departments_insert_admin on public.project_departments for insert to authenticated with check ((select private.has_project_role(project_id,array['admin'])));
create policy departments_update_admin on public.project_departments for update to authenticated using ((select private.has_project_role(project_id,array['admin']))) with check ((select private.has_project_role(project_id,array['admin'])));
create policy departments_delete_admin on public.project_departments for delete to authenticated using ((select private.has_project_role(project_id,array['admin'])));

create policy approvals_read_project on public.approval_requests for select to authenticated using ((select private.is_project_member(project_id)));
create policy approvals_submit_member on public.approval_requests for insert to authenticated with check (submitted_by=(select auth.uid()) and (select private.is_project_member(project_id)));
create policy approvals_review_admin on public.approval_requests for update to authenticated using ((select private.has_project_role(project_id,array['admin']))) with check ((select private.has_project_role(project_id,array['admin'])));

create policy approval_actions_read_project on public.approval_actions for select to authenticated using (
  exists (select 1 from public.approval_requests ar where ar.id=approval_request_id and (select private.is_project_member(ar.project_id)))
);
create policy approval_actions_add_project_member on public.approval_actions for insert to authenticated with check (
  action_by=(select auth.uid()) and
  exists (select 1 from public.approval_requests ar where ar.id=approval_request_id and (select private.is_project_member(ar.project_id)))
);
create policy audit_logs_read_admin on public.audit_logs for select to authenticated using (
  project_id is not null and (select private.has_project_role(project_id,array['admin']))
);
