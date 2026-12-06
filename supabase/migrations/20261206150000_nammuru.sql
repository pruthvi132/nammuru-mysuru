-- Nammuru Mysuru: college and shared work on each card, and the katte (a line said out loud at a place).
--   profiles.college — where they studied (optional, up to 80 characters)
--   profiles.work    — up to six pieces of shared work: [{id, title, link (https), kind, line, t}], checked by valid_work()
--   katte            — anyone visiting reads lines from residents; residents post only through post_katte()
-- redeem_invite() and approve_application() now copy college and work from the profile they're given.

create or replace function public.valid_work(w jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select jsonb_typeof(w) = 'array' and jsonb_array_length(w) <= 6 and not exists (
    select 1 from jsonb_array_elements(w) e
     where jsonb_typeof(e) <> 'object'
        or char_length(coalesce(e ->> 'id', '')) not between 1 and 40
        or char_length(coalesce(e ->> 'title', '')) not between 1 and 80
        or coalesce(e ->> 'link', '') !~ '^https://[^\s]+$'
        or char_length(e ->> 'link') > 300
        or coalesce(e ->> 'kind', '') not in ('design', 'code', 'product', 'film', 'writing', 'art', 'other')
        or char_length(coalesce(e ->> 'line', '')) > 160
  )
$$;

alter table public.profiles add column if not exists college text check (char_length(college) <= 80);
alter table public.profiles add column if not exists work jsonb not null default '[]'::jsonb;
alter table public.profiles drop constraint if exists profiles_work_check;
alter table public.profiles add constraint profiles_work_check check (public.valid_work(work));

grant update (college, work) on public.profiles to authenticated;

-- Copy college and work from an application or invite into the new card.
create or replace function public.profile_extras(p_user uuid, p jsonb) returns void
language plpgsql volatile security definer set search_path = public as $$
declare
  w jsonb := coalesce(p -> 'work', '[]'::jsonb);
begin
  update public.profiles
     set college = left(nullif(trim(coalesce(p ->> 'college', '')), ''), 80),
         work = case when public.valid_work(w) then w else '[]'::jsonb end
   where id = p_user;
end $$;

revoke execute on function public.profile_extras(uuid, jsonb) from public, anon, authenticated;

create or replace function public.redeem_invite(p_code text, p_profile jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  r public.invites;
  st text;
begin
  if uid is null then
    return jsonb_build_object('ok', false, 'state', 'signed_out');
  end if;
  select * into r from public.invites where code = upper(trim(p_code)) for update;
  st := public.invite_state(r);
  if st <> 'ok' then
    return jsonb_build_object('ok', false, 'state', st);
  end if;
  insert into public.profiles as p (
    id, name, role, company, location, building, previously, open_to_work, skills,
    portfolio, linkedin, x, character, spot, status, invited_by
  ) values (
    uid, p_profile ->> 'name', p_profile ->> 'role', nullif(p_profile ->> 'company', ''),
    coalesce(nullif(p_profile ->> 'location', ''), 'Palace Quarter'),
    nullif(p_profile ->> 'building', ''), nullif(p_profile ->> 'previously', ''),
    coalesce((p_profile ->> 'open_to_work')::boolean, false),
    coalesce(array(select jsonb_array_elements_text(p_profile -> 'skills')), '{}'),
    nullif(p_profile ->> 'portfolio', ''), nullif(p_profile ->> 'linkedin', ''), nullif(p_profile ->> 'x', ''),
    coalesce(nullif(p_profile ->> 'character', ''), 'designer'),
    coalesce(nullif(p_profile ->> 'spot', ''), 'junction'),
    'approved', r.owner
  )
  on conflict (id) do update set
    name = excluded.name, role = excluded.role, company = excluded.company,
    location = excluded.location, building = excluded.building, previously = excluded.previously,
    open_to_work = excluded.open_to_work, skills = excluded.skills, portfolio = excluded.portfolio,
    linkedin = excluded.linkedin, x = excluded.x, character = excluded.character, spot = excluded.spot,
    status = 'approved', invited_by = excluded.invited_by;
  perform public.profile_extras(uid, p_profile);
  update public.invites set state = 'used', used_by = uid, used_at = now() where code = r.code;
  if not exists (select 1 from public.invites where owner = uid) then
    perform public.issue_invites(uid, public.setting_int('invites_per_member', 2));
  end if;
  return jsonb_build_object('ok', true);
end $$;

grant execute on function public.redeem_invite(text, jsonb) to authenticated;

create or replace function public.approve_application(p_id uuid, p_note text default null) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  a public.applications;
  p jsonb;
begin
  if not public.is_admin() then
    return jsonb_build_object('ok', false, 'state', 'not_admin');
  end if;
  select * into a from public.applications where id = p_id for update;
  if a.id is null then
    return jsonb_build_object('ok', false, 'state', 'missing');
  end if;
  if a.status not in ('paid', 'under_review') then
    return jsonb_build_object('ok', false, 'state', 'not_reviewable', 'status', a.status);
  end if;
  p := a.profile;
  insert into public.profiles as pr (
    id, name, role, company, location, building, previously, open_to_work, skills,
    portfolio, linkedin, x, character, spot, status
  ) values (
    a.user_id, p ->> 'name', p ->> 'role', nullif(p ->> 'company', ''),
    coalesce(nullif(p ->> 'location', ''), 'Palace Quarter'),
    nullif(p ->> 'building', ''), nullif(p ->> 'previously', ''),
    coalesce((p ->> 'open_to_work')::boolean, false),
    coalesce(array(select jsonb_array_elements_text(p -> 'skills')), '{}'),
    nullif(p ->> 'portfolio', ''), nullif(p ->> 'linkedin', ''), nullif(p ->> 'x', ''),
    coalesce(nullif(p ->> 'character', ''), 'designer'),
    coalesce(nullif(p ->> 'spot', ''), 'junction'),
    'approved'
  )
  on conflict (id) do update set
    name = excluded.name, role = excluded.role, company = excluded.company,
    location = excluded.location, building = excluded.building, previously = excluded.previously,
    open_to_work = excluded.open_to_work, skills = excluded.skills, portfolio = excluded.portfolio,
    linkedin = excluded.linkedin, x = excluded.x, character = excluded.character, spot = excluded.spot,
    status = 'approved';
  perform public.profile_extras(a.user_id, p);
  if not exists (select 1 from public.invites where owner = a.user_id) then
    perform public.issue_invites(a.user_id, public.setting_int('invites_per_member', 2));
  end if;
  update public.applications
    set status = 'approved', reviewer = auth.uid(), reason = nullif(trim(p_note), ''), decided_at = now()
    where id = a.id;
  return jsonb_build_object('ok', true);
end $$;

grant execute on function public.approve_application(uuid, text) to authenticated;

-- The katte: short lines residents say at a place. Anyone visiting can read lines from residents;
-- only residents can post, and only through post_katte (which keeps the pace sane).
create table if not exists public.katte (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  district    text not null check (char_length(district) between 1 and 30),
  body        text not null check (char_length(body) between 1 and 280),
  created_at  timestamptz not null default now()
);

create index if not exists katte_district on public.katte (district, created_at desc);
create index if not exists katte_user on public.katte (user_id, created_at desc);

alter table public.katte enable row level security;

drop policy if exists "katte: lines from residents" on public.katte;
create policy "katte: lines from residents" on public.katte for select
  using (public.is_member(user_id));

drop policy if exists "katte: take back your own line" on public.katte;
create policy "katte: take back your own line" on public.katte for delete
  using (auth.uid() = user_id);

revoke all on public.katte from anon, authenticated;
grant select on public.katte to anon, authenticated;
grant delete on public.katte to authenticated;

create or replace function public.post_katte(p_district text, p_body text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  v_body text := btrim(coalesce(p_body, ''));
  v_district text := btrim(coalesce(p_district, ''));
  k public.katte;
begin
  if me is null then return jsonb_build_object('ok', false, 'state', 'signed_out'); end if;
  if not public.is_member(me) then return jsonb_build_object('ok', false, 'state', 'not_member'); end if;
  if char_length(v_body) = 0 then return jsonb_build_object('ok', false, 'state', 'empty'); end if;
  if char_length(v_body) > 280 then return jsonb_build_object('ok', false, 'state', 'too_long'); end if;
  if char_length(v_district) not between 1 and 30 then return jsonb_build_object('ok', false, 'state', 'invalid'); end if;
  if (select count(*) from public.katte where user_id = me and created_at > now() - interval '1 minute') >= 5
     or (select count(*) from public.katte where user_id = me and created_at > now() - interval '1 day') >= 100 then
    return jsonb_build_object('ok', false, 'state', 'slow_down');
  end if;
  insert into public.katte (user_id, district, body) values (me, v_district, v_body) returning * into k;
  return jsonb_build_object('ok', true, 'line',
    jsonb_build_object('id', k.id, 'user_id', k.user_id, 'district', k.district, 'body', k.body, 'created_at', k.created_at));
end $$;

revoke execute on function public.post_katte(text, text) from public, anon;
grant execute on function public.post_katte(text, text) to authenticated;

-- New katte lines reach everyone in the city as they're said.
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'katte') then
    alter publication supabase_realtime add table public.katte;
  end if;
end $$;
