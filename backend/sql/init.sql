-- Local Postgres schema for Express API

create table if not exists public.profiles (
  id uuid primary key,
  email text,
  full_name text,
  avatar_url text,
  onboarded boolean not null default false,
  workspace_seeded boolean not null default false,
  password_hash text,
  google_sub text,
  email_verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists profiles_google_sub_uidx
  on public.profiles (google_sub)
  where google_sub is not null;

create table if not exists public.email_verification_tokens (
  id uuid primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists email_verification_tokens_user_idx
  on public.email_verification_tokens (user_id);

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

-- Existing volumes skip CREATE TABLE, so add the column explicitly.
alter table public.profiles
  add column if not exists email_verified_at timestamptz;

create table if not exists public.schema_migrations (
  id text primary key,
  applied_at timestamptz not null default now()
);

-- One-time: keep accounts created before email verification.
do $$
begin
  if not exists (
    select 1 from public.schema_migrations where id = '20260916_email_verification_backfill'
  ) then
    update public.profiles
      set email_verified_at = coalesce(email_verified_at, created_at)
      where email_verified_at is null;
    insert into public.schema_migrations (id)
      values ('20260916_email_verification_backfill');
  end if;
end $$;
