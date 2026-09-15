-- Local Postgres schema for Express API (mirrors Supabase public tables)

create table if not exists public.profiles (
  id uuid primary key,
  email text,
  full_name text,
  avatar_url text,
  onboarded boolean not null default false,
  workspace_seeded boolean not null default false,
  password_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.flows (
  id text not null,
  user_id uuid not null references public.profiles (id) on delete cascade,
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

create table if not exists public.runs (
  id text not null,
  user_id uuid not null references public.profiles (id) on delete cascade,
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

create table if not exists public.session (
  sid varchar not null collate "default",
  sess json not null,
  expire timestamp(6) not null,
  constraint session_pkey primary key (sid)
);
create index if not exists idx_session_expire on public.session (expire);
