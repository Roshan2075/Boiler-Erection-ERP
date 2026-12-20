-- Employee self-registration: profiles are created by the auth trigger in a pending state.
create or replace function private.handle_new_user_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, phone, employee_code, global_role, is_active)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), 'New Employee'),
    nullif(trim(new.raw_user_meta_data ->> 'phone'), ''),
    null,
    'user',
    false
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute function private.handle_new_user_profile();

drop policy if exists profiles_insert_self on public.profiles;
drop policy if exists profiles_update_super_admin on public.profiles;
create policy profiles_update_super_admin
  on public.profiles for update to authenticated
  using ((select private.is_super_admin()))
  with check ((select private.is_super_admin()));

revoke all on public.profiles from anon;
revoke insert on public.profiles from authenticated;
revoke update (is_active) on public.profiles from authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, phone) on public.profiles to authenticated;
