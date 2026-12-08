-- Project EL: database schema (v1)
-- Paste this whole file into Supabase -> SQL Editor -> New query -> Run.
-- Safe to run once on an empty project.

-- ---------------------------------------------------------------- types
create type public.case_status as enum (
  'reported', 'accepted', 'on_the_way', 'reached', 'in_treatment',
  'returned_to_area', 'adopted', 'in_shelter', 'passed_away',
  'not_found', 'duplicate', 'invalid'
);

create type public.org_status as enum ('pending', 'approved', 'rejected');

-- ---------------------------------------------------------------- tables
create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  full_name  text,
  phone      text,
  role       text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

create table public.organizations (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null references auth.users (id) on delete cascade,
  name          text not null,
  phone         text not null,
  area_note     text,                       -- e.g. "South Delhi"
  lat           double precision,           -- base location, used for "nearest"
  lng           double precision,
  animal_types  text[] not null default '{}', -- empty = handles any
  status        public.org_status not null default 'pending',
  created_at    timestamptz not null default now()
);

create table public.cases (
  id               uuid primary key default gen_random_uuid(),
  reporter_id      uuid not null references auth.users (id) on delete cascade,
  animal_type      text not null check (animal_type in ('dog','cat','cow','bird','monkey','other')),
  description      text,
  landmark         text,
  lat              double precision not null,
  lng              double precision not null,
  photo_path       text,
  status           public.case_status not null default 'reported',
  assigned_org_id  uuid references public.organizations (id),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create table public.case_events (
  id         uuid primary key default gen_random_uuid(),
  case_id    uuid not null references public.cases (id) on delete cascade,
  status     public.case_status not null,
  note       text,
  actor_id   uuid references auth.users (id),
  created_at timestamptz not null default now()
);

create table public.case_alerts (
  case_id    uuid not null references public.cases (id) on delete cascade,
  org_id     uuid not null references public.organizations (id) on delete cascade,
  status     text not null default 'pending' check (status in ('pending','accepted','declined')),
  alerted_at timestamptz not null default now(),
  primary key (case_id, org_id)
);

create index on public.cases (reporter_id);
create index on public.cases (status);
create index on public.case_events (case_id);
create index on public.case_alerts (org_id);

-- ---------------------------------------------------------------- helpers
create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create function public.my_org_ids() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select id from public.organizations where owner_id = auth.uid() and status = 'approved';
$$;

create function public.can_see_case(p_case uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select
    public.is_admin()
    or exists (select 1 from public.cases c where c.id = p_case and c.reporter_id = auth.uid())
    or exists (select 1 from public.case_alerts a where a.case_id = p_case and a.org_id in (select public.my_org_ids()));
$$;

-- new sign-up -> profile row
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------- row level security
alter table public.profiles      enable row level security;
alter table public.organizations enable row level security;
alter table public.cases         enable row level security;
alter table public.case_events   enable row level security;
alter table public.case_alerts   enable row level security;

-- profiles: read own (or admin); update only name and phone, never role
create policy profiles_read   on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy profiles_update on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
revoke update on public.profiles from authenticated, anon;
grant  update (full_name, phone) on public.profiles to authenticated;

-- organizations: approved ones are public; owners and admins see their own
create policy orgs_read on public.organizations for select
  using (status = 'approved' or owner_id = auth.uid() or public.is_admin());
create policy orgs_insert on public.organizations for insert to authenticated
  with check (owner_id = auth.uid() and status = 'pending');
create policy orgs_update_own on public.organizations for update to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
revoke update on public.organizations from authenticated, anon;
grant  update (name, phone, area_note, lat, lng, animal_types) on public.organizations to authenticated;

-- cases, events, alerts: read only what you are allowed to see.
-- All writes go through the functions below (no insert/update policies on purpose).
create policy cases_read  on public.cases       for select using (public.can_see_case(id));
create policy events_read on public.case_events for select using (public.can_see_case(case_id));
create policy alerts_read on public.case_alerts for select
  using (org_id in (select public.my_org_ids()) or public.is_admin());

-- ---------------------------------------------------------------- table access
-- Newer Supabase projects do not give the API roles access to new tables
-- automatically. Row level security above still decides which rows are visible.
grant usage on schema public to anon, authenticated;
grant select on public.organizations to anon, authenticated;
grant insert on public.organizations to authenticated;
grant select on public.profiles, public.cases, public.case_events, public.case_alerts to authenticated;

-- ---------------------------------------------------------------- actions
create function public.distance_km(lat1 double precision, lng1 double precision,
                                   lat2 double precision, lng2 double precision)
returns double precision language sql immutable set search_path = '' as $$
  select 6371 * 2 * asin(sqrt(
    power(sin(radians((lat2 - lat1) / 2)), 2) +
    cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians((lng2 - lng1) / 2)), 2)
  ));
$$;

-- Reporter files a case; nearby approved teams are alerted.
create function public.create_case(
  p_animal text, p_description text, p_landmark text,
  p_lat double precision, p_lng double precision, p_photo_path text
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;

  insert into public.cases (reporter_id, animal_type, description, landmark, lat, lng, photo_path)
  values (auth.uid(), p_animal, p_description, p_landmark, p_lat, p_lng, p_photo_path)
  returning id into v_id;

  insert into public.case_events (case_id, status, actor_id) values (v_id, 'reported', auth.uid());

  insert into public.case_alerts (case_id, org_id)
  select v_id, o.id
  from public.organizations o
  where o.status = 'approved'
    and o.lat is not null and o.lng is not null
    and (cardinality(o.animal_types) = 0 or p_animal = any (o.animal_types))
    and public.distance_km(p_lat, p_lng, o.lat, o.lng) <= 15
  order by public.distance_km(p_lat, p_lng, o.lat, o.lng)
  limit 5;

  return v_id;
end;
$$;

-- Responder accepts or declines. First to accept wins.
create function public.respond_to_case(p_case uuid, p_action text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_org uuid;
begin
  select a.org_id into v_org
  from public.case_alerts a
  where a.case_id = p_case and a.org_id in (select public.my_org_ids())
  limit 1;
  if v_org is null then raise exception 'This case was not sent to your team'; end if;

  if p_action = 'decline' then
    update public.case_alerts set status = 'declined' where case_id = p_case and org_id = v_org;
  elsif p_action = 'accept' then
    update public.cases
       set assigned_org_id = v_org, status = 'accepted', updated_at = now()
     where id = p_case and assigned_org_id is null and status = 'reported';
    if not found then raise exception 'Another team already accepted this case'; end if;
    update public.case_alerts set status = 'accepted' where case_id = p_case and org_id = v_org;
    insert into public.case_events (case_id, status, actor_id) values (p_case, 'accepted', auth.uid());
  else
    raise exception 'Unknown action';
  end if;
end;
$$;

-- The accepting team moves the case forward.
create function public.update_case_status(p_case uuid, p_status public.case_status, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_status in ('reported', 'accepted') then raise exception 'Invalid status'; end if;
  update public.cases
     set status = p_status, updated_at = now()
   where id = p_case and assigned_org_id in (select public.my_org_ids());
  if not found then raise exception 'You are not assigned to this case'; end if;
  insert into public.case_events (case_id, status, note, actor_id) values (p_case, p_status, p_note, auth.uid());
end;
$$;

-- Admin: approve or reject a team.
create function public.admin_set_org_status(p_org uuid, p_status public.org_status) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  update public.organizations set status = p_status where id = p_org;
end;
$$;

-- Admin: alert more teams for an unanswered case.
create function public.admin_widen_alerts(p_case uuid, p_radius_km double precision default 40)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  v_c public.cases;
  v_n integer;
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  select * into v_c from public.cases where id = p_case;
  insert into public.case_alerts (case_id, org_id)
  select p_case, o.id from public.organizations o
  where o.status = 'approved' and o.lat is not null and o.lng is not null
    and public.distance_km(v_c.lat, v_c.lng, o.lat, o.lng) <= p_radius_km
  on conflict do nothing;
  get diagnostics v_n = row_count;
  return v_n;
end;
$$;

-- Only signed-in users may call the actions.
revoke execute on all functions in schema public from public, anon;
grant  execute on function
  public.create_case, public.respond_to_case, public.update_case_status,
  public.admin_set_org_status, public.admin_widen_alerts, public.distance_km
  to authenticated;
grant execute on function
  public.is_admin, public.my_org_ids, public.can_see_case
  to authenticated, anon;

-- ---------------------------------------------------------------- photos
insert into storage.buckets (id, name, public)
values ('case-photos', 'case-photos', true)
on conflict do nothing;

create policy photos_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'case-photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------------------------------------------------------------- live updates
alter publication supabase_realtime add table public.cases, public.case_events;

-- ---------------------------------------------------------------- make yourself admin (run AFTER you sign up in the app)
-- update public.profiles set role = 'admin'
--  where id = (select id from auth.users where email = 'YOUR_EMAIL_HERE');
