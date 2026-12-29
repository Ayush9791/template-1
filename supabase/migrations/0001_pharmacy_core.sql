-- Pharmacy website + inventory CRM template. Apply to each pharmacy's own Supabase project.
create extension if not exists pgcrypto;
create table if not exists public.pharmacies (
 id uuid primary key default gen_random_uuid(),name text not null,licence_number text,licence_holder text,address text,phone text,email text,opening_hours text,pharmacist_name text,pharmacist_registration text,website_notice text,is_published boolean not null default false,created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create table if not exists public.pharmacy_members (
 id uuid primary key default gen_random_uuid(),pharmacy_id uuid not null references public.pharmacies(id) on delete cascade,user_id uuid not null references auth.users(id) on delete cascade,role text not null check(role in('owner','admin','pharmacist','staff')),is_active boolean not null default true,created_at timestamptz not null default now(),unique(pharmacy_id,user_id)
);
create table if not exists public.medicines (
 id uuid primary key default gen_random_uuid(),pharmacy_id uuid not null references public.pharmacies(id) on delete cascade,name text not null,brand text,generic_name text,strength text,pack_size text,category text,quantity integer not null default 0 check(quantity>=0),expiry_date date,mrp numeric(10,2) check(mrp is null or mrp>=0),public_status text not null default 'in_stock' check(public_status in('in_stock','limited','out_of_stock')),is_published boolean not null default false,updated_by uuid references auth.users(id) on delete set null,created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create index if not exists pharmacy_members_user_idx on public.pharmacy_members(user_id);
create index if not exists medicines_pharmacy_idx on public.medicines(pharmacy_id);
create schema if not exists private;
revoke all on schema private from public;grant usage on schema private to authenticated;
create or replace function private.is_pharmacy_member(target_pharmacy uuid,allowed_roles text[] default null) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.pharmacy_members pm where pm.pharmacy_id=target_pharmacy and pm.user_id=(select auth.uid()) and pm.is_active and (allowed_roles is null or pm.role=any(allowed_roles)));
$$;
revoke all on function private.is_pharmacy_member(uuid,text[]) from public;grant execute on function private.is_pharmacy_member(uuid,text[]) to authenticated;
alter table public.pharmacies enable row level security;alter table public.pharmacy_members enable row level security;alter table public.medicines enable row level security;
drop policy if exists "Public can read published pharmacies" on public.pharmacies;create policy "Public can read published pharmacies" on public.pharmacies for select to anon,authenticated using(is_published);
drop policy if exists "Members can read their pharmacy" on public.pharmacies;create policy "Members can read their pharmacy" on public.pharmacies for select to authenticated using(private.is_pharmacy_member(id));
drop policy if exists "Owners and admins update pharmacy" on public.pharmacies;create policy "Owners and admins update pharmacy" on public.pharmacies for update to authenticated using(private.is_pharmacy_member(id,array['owner','admin'])) with check(private.is_pharmacy_member(id,array['owner','admin']));
drop policy if exists "Members read own membership" on public.pharmacy_members;create policy "Members read own membership" on public.pharmacy_members for select to authenticated using(user_id=(select auth.uid()) or private.is_pharmacy_member(pharmacy_id,array['owner','admin']));
drop policy if exists "Public reads published medicines" on public.medicines;create policy "Public reads published medicines" on public.medicines for select to anon,authenticated using(is_published and exists(select 1 from public.pharmacies p where p.id=pharmacy_id and p.is_published));
drop policy if exists "Members read inventory" on public.medicines;create policy "Members read inventory" on public.medicines for select to authenticated using(private.is_pharmacy_member(pharmacy_id));
drop policy if exists "Managers add inventory" on public.medicines;create policy "Managers add inventory" on public.medicines for insert to authenticated with check(private.is_pharmacy_member(pharmacy_id,array['owner','admin','pharmacist']));
drop policy if exists "Managers update inventory" on public.medicines;create policy "Managers update inventory" on public.medicines for update to authenticated using(private.is_pharmacy_member(pharmacy_id,array['owner','admin','pharmacist'])) with check(private.is_pharmacy_member(pharmacy_id,array['owner','admin','pharmacist']));
drop policy if exists "Admins delete inventory" on public.medicines;create policy "Admins delete inventory" on public.medicines for delete to authenticated using(private.is_pharmacy_member(pharmacy_id,array['owner','admin']));
grant select on public.pharmacies to anon,authenticated;
grant select on public.medicines to authenticated;revoke select on public.medicines from anon;
grant select(id,pharmacy_id,name,brand,generic_name,strength,pack_size,category,public_status,mrp,updated_at) on public.medicines to anon;
grant select on public.pharmacy_members to authenticated;grant insert,update,delete on public.medicines to authenticated;grant update on public.pharmacies to authenticated;
create or replace function public.update_medicine_quantity(target_medicine uuid,new_quantity integer) returns void language plpgsql security definer set search_path='' as $$
declare target_pharmacy uuid;
begin
 if auth.uid() is null then raise exception 'Authentication required';end if;
 if new_quantity is null or new_quantity<0 then raise exception 'Quantity must be zero or greater';end if;
 select pharmacy_id into target_pharmacy from public.medicines where id=target_medicine;
 if target_pharmacy is null or not private.is_pharmacy_member(target_pharmacy,array['owner','admin','pharmacist','staff']) then raise exception 'Not authorised to update this stock record';end if;
 update public.medicines set quantity=new_quantity,public_status=case when new_quantity=0 then 'out_of_stock' else public_status end,updated_by=auth.uid(),updated_at=now() where id=target_medicine and pharmacy_id=target_pharmacy;
end;$$;
revoke all on function public.update_medicine_quantity(uuid,integer) from public;grant execute on function public.update_medicine_quantity(uuid,integer) to authenticated;
create or replace function public.create_pharmacy_for_current_user(pharmacy_name text,licence_no text default null,premises_address text default null) returns uuid language plpgsql security definer set search_path='' as $$
declare new_pharmacy_id uuid;
begin
 if auth.uid() is null then raise exception 'Authentication required';end if;
 if length(trim(coalesce(pharmacy_name,'')))<2 then raise exception 'Enter a valid pharmacy name';end if;
 if exists(select 1 from public.pharmacy_members where user_id=auth.uid() and role='owner' and is_active) then raise exception 'This account already owns a pharmacy';end if;
 insert into public.pharmacies(name,licence_number,address) values(trim(pharmacy_name),nullif(trim(licence_no),''),nullif(trim(premises_address),'')) returning id into new_pharmacy_id;
 insert into public.pharmacy_members(pharmacy_id,user_id,role) values(new_pharmacy_id,auth.uid(),'owner');return new_pharmacy_id;
end;$$;
revoke all on function public.create_pharmacy_for_current_user(text,text,text) from public;grant execute on function public.create_pharmacy_for_current_user(text,text,text) to authenticated;
