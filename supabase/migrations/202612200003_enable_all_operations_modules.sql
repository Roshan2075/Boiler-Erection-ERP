create table if not exists public.project_records (
 id uuid primary key default gen_random_uuid(),
 project_id uuid not null references public.projects(id) on delete cascade,
 module_key text not null check (module_key in ('planning','drawings','manpower','materials','equipment','quality','safety','vendor_billing','customer_billing')),
 title text not null,
 reference_no text,
 record_date date not null default current_date,
 amount numeric(16,2),
 quantity numeric(16,3),
 unit text,
 status text not null default 'open',
 details jsonb not null default '{}'::jsonb,
 created_by uuid not null default auth.uid() references auth.users(id),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists project_records_project_module_date_idx on public.project_records(project_id,module_key,record_date desc);
alter table public.project_records enable row level security;
drop policy if exists project_records_read on public.project_records;
create policy project_records_read on public.project_records for select to authenticated using ((select private.is_project_member(project_id)));
drop policy if exists project_records_insert on public.project_records;
create policy project_records_insert on public.project_records for insert to authenticated with check (created_by=(select auth.uid()) and (select private.has_project_role(project_id,array['admin','engineer'])));
drop policy if exists project_records_update on public.project_records;
create policy project_records_update on public.project_records for update to authenticated using ((select private.has_project_role(project_id,array['admin'])) or (created_by=(select auth.uid()) and (select private.has_project_role(project_id,array['engineer','admin'])))) with check ((select private.has_project_role(project_id,array['admin'])) or (created_by=(select auth.uid()) and (select private.has_project_role(project_id,array['engineer','admin']))));
drop policy if exists project_records_delete on public.project_records;
create policy project_records_delete on public.project_records for delete to authenticated using ((select private.has_project_role(project_id,array['admin'])));
grant select,insert,update,delete on public.project_records to authenticated;

drop policy if exists dpr_update_owner_or_admin on public.dpr_entries;
create policy dpr_update_owner_or_admin on public.dpr_entries for update to authenticated
using ((select private.has_project_role(project_id,array['admin'])) or (created_by=(select auth.uid()) and status in ('draft','revision_required') and (select private.has_project_role(project_id,array['engineer','admin']))))
with check ((select private.has_project_role(project_id,array['admin'])) or (created_by=(select auth.uid()) and status in ('draft','submitted','revision_required') and (select private.has_project_role(project_id,array['engineer','admin']))));
