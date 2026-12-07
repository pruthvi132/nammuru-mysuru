-- The Mysuru passport: which places a resident has stamped (place id -> when, ms), so it follows them across
-- devices. Visitors keep theirs on the device only. Private to its owner.
create table if not exists public.passports (
  user_id uuid primary key references auth.users (id) on delete cascade,
  stamps jsonb not null default '{}'::jsonb
    check (jsonb_typeof(stamps) = 'object' and pg_column_size(stamps) <= 8192),
  updated_at timestamptz not null default now()
);

alter table public.passports enable row level security;

drop policy if exists "own passport: read" on public.passports;
create policy "own passport: read" on public.passports for select using (auth.uid() = user_id);
drop policy if exists "own passport: insert" on public.passports;
create policy "own passport: insert" on public.passports for insert with check (auth.uid() = user_id);
drop policy if exists "own passport: update" on public.passports;
create policy "own passport: update" on public.passports for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

revoke all on public.passports from anon;
grant select, insert, update on public.passports to authenticated;
