create table if not exists public.warera_user_snapshots (
  id bigserial primary key,
  user_id text not null,
  player_name text not null,
  country_name text,
  game_url text not null,
  payload jsonb not null,
  recorded_at timestamptz not null default now()
);

create index if not exists idx_warera_user_snapshots_uid_time
  on public.warera_user_snapshots (user_id, recorded_at desc);

alter table public.warera_user_snapshots enable row level security;

create policy "Allow public access for warera_revo bot"
  on public.warera_user_snapshots
  for all
  using (true)
  with check (true);
