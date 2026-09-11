-- Run this in Supabase: Dashboard > SQL Editor > New query

create table if not exists rooms (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  state jsonb not null,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists rooms_set_updated_at on rooms;
create trigger rooms_set_updated_at
before update on rooms
for each row execute procedure set_updated_at();

-- Row Level Security. This game has no login, so anyone holding a
-- 4-letter room code can read and write that room's state -- fine
-- for a casual game with friends, not for anything sensitive.
-- If you add Supabase Auth later, tighten these to check auth.uid()
-- against a players/rooms relation instead of using(true).
alter table rooms enable row level security;

drop policy if exists "public read" on rooms;
create policy "public read" on rooms for select using (true);

drop policy if exists "public insert" on rooms;
create policy "public insert" on rooms for insert with check (true);

drop policy if exists "public update" on rooms;
create policy "public update" on rooms for update using (true);

-- Enable Realtime for this table so players see updates instantly
-- instead of polling. (Also confirm it's on in Dashboard > Database
-- > Replication > supabase_realtime.)
alter publication supabase_realtime add table rooms;
