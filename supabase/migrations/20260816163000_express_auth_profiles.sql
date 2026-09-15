-- Express-owned auth: profiles no longer require auth.users
alter table public.profiles drop constraint if exists profiles_id_fkey;

alter table public.profiles
  add column if not exists password_hash text;

-- Session store for express-session + connect-pg-simple
create table if not exists public.session (
  sid varchar not null collate "default",
  sess json not null,
  expire timestamp(6) not null,
  constraint session_pkey primary key (sid)
);
create index if not exists idx_session_expire on public.session (expire);
