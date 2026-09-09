-- Flows and runs owned by authenticated users (composite PK keeps stable demo ids per user)

create table if not exists public.flows (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  domain text not null,
  status text not null,
  schedule jsonb not null default '{}'::jsonb,
  tracked_fields jsonb not null default '[]'::jsonb,
  steps jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  last_run_at timestamptz,
  next_run_at timestamptz,
  success_rate double precision not null default 1,
  last_change_summary text,
  is_demo_seed boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create index if not exists flows_user_id_idx on public.flows (user_id);
create index if not exists flows_user_last_run_idx on public.flows (user_id, last_run_at desc nulls last);

create table if not exists public.runs (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  flow_id text not null,
  status text not null,
  started_at timestamptz not null,
  completed_at timestamptz,
  duration_ms integer,
  summary text,
  steps jsonb not null default '[]'::jsonb,
  results jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id),
  foreign key (user_id, flow_id) references public.flows (user_id, id) on delete cascade
);

create index if not exists runs_user_flow_started_idx
  on public.runs (user_id, flow_id, started_at desc);
create index if not exists runs_user_started_idx
  on public.runs (user_id, started_at desc);

alter table public.flows enable row level security;
alter table public.runs enable row level security;

grant select, insert, update, delete on table public.flows to authenticated;
grant select, insert, update, delete on table public.runs to authenticated;

create policy "Users can select own flows"
  on public.flows for select to authenticated
  using ( (select auth.uid()) = user_id );

create policy "Users can insert own flows"
  on public.flows for insert to authenticated
  with check ( (select auth.uid()) = user_id );

create policy "Users can update own flows"
  on public.flows for update to authenticated
  using ( (select auth.uid()) = user_id )
  with check ( (select auth.uid()) = user_id );

create policy "Users can delete own flows"
  on public.flows for delete to authenticated
  using ( (select auth.uid()) = user_id );

create policy "Users can select own runs"
  on public.runs for select to authenticated
  using ( (select auth.uid()) = user_id );

create policy "Users can insert own runs"
  on public.runs for insert to authenticated
  with check ( (select auth.uid()) = user_id );

create policy "Users can update own runs"
  on public.runs for update to authenticated
  using ( (select auth.uid()) = user_id )
  with check ( (select auth.uid()) = user_id );

create policy "Users can delete own runs"
  on public.runs for delete to authenticated
  using ( (select auth.uid()) = user_id );

-- Marks whether this user already received starter seed (avoids re-seed after discard-all)
alter table public.profiles
  add column if not exists workspace_seeded boolean not null default false;
