-- Security hardening migration. Apply after 0001_pharmacy_core.sql.
-- 1) Close public owner provisioning. Owner accounts must be provisioned by a trusted
--    Supabase project administrator until a verified invitation workflow is implemented.
revoke all on function public.create_pharmacy_for_current_user(text,text,text) from public;
revoke all on function public.create_pharmacy_for_current_user(text,text,text) from anon;
revoke all on function public.create_pharmacy_for_current_user(text,text,text) from authenticated;

-- 2) Restrict anonymous pharmacy profile reads to fields rendered by the public website.
revoke select on public.pharmacies from anon;
grant select (id, name, licence_number, licence_holder, address, phone, email,
              opening_hours, pharmacist_name, pharmacist_registration,
              website_notice, is_published)
on public.pharmacies to anon;

-- 3) Append-only inventory quantity audit. No client role receives write access.
create table if not exists public.inventory_audit (
  id bigint generated always as identity primary key,
  pharmacy_id uuid not null references public.pharmacies(id) on delete cascade,
  medicine_id uuid not null,
  old_quantity integer not null,
  new_quantity integer not null,
  changed_by uuid,
  changed_at timestamptz not null default now()
);
create index if not exists inventory_audit_pharmacy_time_idx
  on public.inventory_audit(pharmacy_id, changed_at desc);
alter table public.inventory_audit enable row level security;
revoke all on public.inventory_audit from anon, authenticated;

create or replace function private.log_inventory_quantity_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.quantity is distinct from new.quantity then
    insert into public.inventory_audit
      (pharmacy_id, medicine_id, old_quantity, new_quantity, changed_by)
    values
      (new.pharmacy_id, new.id, old.quantity, new.quantity, auth.uid());
  end if;
  return new;
end;
$$;
revoke all on function private.log_inventory_quantity_change() from public, anon, authenticated;
drop trigger if exists medicines_quantity_audit on public.medicines;
create trigger medicines_quantity_audit
after update of quantity on public.medicines
for each row execute function private.log_inventory_quantity_change();

-- Owners/admins may inspect the audit trail for their own pharmacy only.
grant select on public.inventory_audit to authenticated;
drop policy if exists "Managers read own inventory audit" on public.inventory_audit;
create policy "Managers read own inventory audit"
on public.inventory_audit for select to authenticated
using (private.is_pharmacy_member(pharmacy_id, array['owner','admin']));

-- 4) Add basic security headers at the database boundary by keeping the audit table
--    inaccessible to anonymous clients and relying on RLS for authenticated reads.
