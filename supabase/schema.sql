-- =====================================================================================
--  Smart Backpack Dashboard: complete Supabase database setup
--
--  HOW TO USE (details in docs/SETUP_GUIDE.md):
--    Supabase dashboard -> SQL Editor -> New query -> paste this whole file -> Run.
--  It is safe to run more than once ("if not exists" / "or replace" everywhere).
--
--  WHAT IT CREATES
--    5 tables, Row Level Security (each user sees only their own data), and a trigger that
--    automatically creates a device + default settings for every new user.
--
--  If you already have working tables from an earlier setup, you do NOT need to run this.
-- =====================================================================================

create extension if not exists pgcrypto;

-- ---------- Tables ----------

-- One row per backpack. owner_id says which user it belongs to.
create table if not exists public.devices (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references auth.users (id) on delete cascade,
  name        text not null default 'Backpack-01',
  created_at  timestamptz not null default now()
);

-- Behaviour settings of one device (what the Settings page edits)
create table if not exists public.device_settings (
  device_id         uuid primary key references public.devices (id) on delete cascade,
  sensitivity       text not null default 'medium' check (sensitivity in ('low', 'medium', 'high')),
  grace_period_s    int  not null default 5   check (grace_period_s between 1 and 300),
  alarm_duration_s  int  not null default 30  check (alarm_duration_s between 1 and 600),
  low_battery_level int  not null default 20  check (low_battery_level between 1 and 99),
  updated_at        timestamptz not null default now()
);

-- Alert preferences of one user
create table if not exists public.user_settings (
  user_id             uuid primary key references auth.users (id) on delete cascade,
  telegram_enabled    boolean not null default true,   -- the "alerts master switch" in the app
  notify_openings     boolean not null default true,
  notify_movement     boolean not null default true,
  notify_theft        boolean not null default true,
  notify_battery      boolean not null default true,
  notify_connectivity boolean not null default false,
  updated_at          timestamptz not null default now()
);

-- The latest known state of a device (one row per device, overwritten regularly)
create table if not exists public.device_status (
  device_id       uuid primary key references public.devices (id) on delete cascade,
  armed           boolean not null default true,
  online          boolean not null default true,
  battery_percent numeric(5, 2) not null default 87,
  battery_voltage numeric(4, 2),
  reed_open       boolean not null default false,
  alarm_on        boolean not null default false,
  motion          text not null default 'still',
  last_seen       timestamptz,
  boot_time       timestamptz,
  is_simulated    boolean not null default true,        -- becomes false when real hardware reports
  updated_at      timestamptz not null default now()
);

-- Every security event ever reported (append-only log)
create table if not exists public.security_events (
  id              bigint generated always as identity primary key,
  device_id       uuid not null references public.devices (id) on delete cascade,
  event_type      text not null check (event_type in (
                    'unauthorized_opening', 'suspicious_movement', 'theft_attempt',
                    'alarm_triggered', 'alarm_stopped', 'backpack_opened', 'backpack_closed',
                    'armed', 'disarmed', 'low_battery', 'wifi_lost', 'wifi_restored')),
  severity        text not null check (severity in ('low', 'medium', 'high', 'critical')),
  description     text,
  battery_percent numeric,
  device_status   text not null default 'online' check (device_status in ('online', 'offline')),
  simulated       boolean not null default true,
  occurred_at     timestamptz not null default now(),
  created_at      timestamptz not null default now()
);

create index if not exists security_events_device_time
  on public.security_events (device_id, occurred_at desc);

-- ---------- Row Level Security ----------
-- The browser only holds the PUBLIC (publishable) key, so these policies are the real lock.
-- Without them anyone with the key could read or delete everything.

alter table public.devices         enable row level security;
alter table public.device_settings enable row level security;
alter table public.user_settings   enable row level security;
alter table public.device_status   enable row level security;
alter table public.security_events enable row level security;

-- Small helper: "does this device belong to the logged-in user?"
create or replace function public.owns_device(target uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.devices d
    where d.id = target and d.owner_id = (select auth.uid())
  );
$$;

-- devices: the owner can read and rename; creating/removing devices is done by the trigger below
drop policy if exists devices_select on public.devices;
drop policy if exists devices_update on public.devices;
create policy devices_select on public.devices for select to authenticated
  using (owner_id = (select auth.uid()));
create policy devices_update on public.devices for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

-- device_settings
drop policy if exists device_settings_select on public.device_settings;
drop policy if exists device_settings_update on public.device_settings;
create policy device_settings_select on public.device_settings for select to authenticated
  using (public.owns_device(device_id));
create policy device_settings_update on public.device_settings for update to authenticated
  using (public.owns_device(device_id)) with check (public.owns_device(device_id));

-- user_settings
drop policy if exists user_settings_select on public.user_settings;
drop policy if exists user_settings_insert on public.user_settings;
drop policy if exists user_settings_update on public.user_settings;
create policy user_settings_select on public.user_settings for select to authenticated
  using (user_id = (select auth.uid()));
create policy user_settings_insert on public.user_settings for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy user_settings_update on public.user_settings for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- device_status
drop policy if exists device_status_select on public.device_status;
drop policy if exists device_status_insert on public.device_status;
drop policy if exists device_status_update on public.device_status;
create policy device_status_select on public.device_status for select to authenticated
  using (public.owns_device(device_id));
create policy device_status_insert on public.device_status for insert to authenticated
  with check (public.owns_device(device_id));
create policy device_status_update on public.device_status for update to authenticated
  using (public.owns_device(device_id)) with check (public.owns_device(device_id));

-- security_events: append-only. The dashboard may add events and may delete SIMULATED ones
-- (the "Reset simulation" button), but it can never edit history or delete real hardware events.
drop policy if exists security_events_select on public.security_events;
drop policy if exists security_events_insert on public.security_events;
drop policy if exists security_events_delete_simulated on public.security_events;
create policy security_events_select on public.security_events for select to authenticated
  using (public.owns_device(device_id));
create policy security_events_insert on public.security_events for insert to authenticated
  with check (public.owns_device(device_id));
create policy security_events_delete_simulated on public.security_events for delete to authenticated
  using (simulated = true and public.owns_device(device_id));

-- ---------- Automatic setup for every new user ----------
create or replace function public.provision_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  new_device uuid;
begin
  insert into public.devices (owner_id) values (new.id) returning id into new_device;
  insert into public.device_settings (device_id) values (new_device);
  insert into public.device_status (device_id) values (new_device);
  insert into public.user_settings (user_id) values (new.id) on conflict do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.provision_new_user();

-- ---------- Catch-up for users that already exist ----------
insert into public.devices (owner_id)
  select u.id from auth.users u
  where not exists (select 1 from public.devices d where d.owner_id = u.id);

insert into public.device_settings (device_id)
  select d.id from public.devices d on conflict do nothing;

insert into public.device_status (device_id)
  select d.id from public.devices d on conflict do nothing;

insert into public.user_settings (user_id)
  select u.id from auth.users u on conflict do nothing;

-- Done. Create a user under Authentication -> Users -> Add user, then sign in to the dashboard.
