-- Apply to an existing local database (init.sql only runs CREATE TABLE on a fresh volume).
alter table public.profiles
  add column if not exists email_verified_at timestamptz;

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

create table if not exists public.schema_migrations (
  id text primary key,
  applied_at timestamptz not null default now()
);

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
