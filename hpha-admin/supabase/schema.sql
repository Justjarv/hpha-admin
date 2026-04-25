-- HPHA Admin - Supabase schema
-- Paste this whole file into Supabase SQL Editor and click Run.
-- Safe to run multiple times.

create table if not exists public.app_data (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create index if not exists app_data_updated_at_idx on public.app_data(updated_at desc);

alter table public.app_data enable row level security;

do $$
begin
  if exists (select 1 from pg_policies where schemaname='public' and tablename='app_data' and policyname='anon_read_app_data') then
    execute 'drop policy anon_read_app_data on public.app_data';
  end if;
  if exists (select 1 from pg_policies where schemaname='public' and tablename='app_data' and policyname='anon_insert_app_data') then
    execute 'drop policy anon_insert_app_data on public.app_data';
  end if;
  if exists (select 1 from pg_policies where schemaname='public' and tablename='app_data' and policyname='anon_update_app_data') then
    execute 'drop policy anon_update_app_data on public.app_data';
  end if;
end $$;

create policy anon_read_app_data on public.app_data for select using (true);
create policy anon_insert_app_data on public.app_data for insert with check (true);
create policy anon_update_app_data on public.app_data for update using (true) with check (true);

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname='supabase_realtime' and schemaname='public' and tablename='app_data'
  ) then
    execute 'alter publication supabase_realtime add table public.app_data';
  end if;
end $$;

insert into public.app_data (key, value) values
  ('hpha-roster-data', jsonb_build_object('data', jsonb_build_object('teams', jsonb_build_object()), 'updatedAt', extract(epoch from now())*1000)),
  ('hpha-team-games',  jsonb_build_object('data', jsonb_build_object(), 'updatedAt', extract(epoch from now())*1000)),
  ('hpha-team-events', jsonb_build_object('data', jsonb_build_object(), 'updatedAt', extract(epoch from now())*1000))
on conflict (key) do nothing;
