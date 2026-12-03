-- Google OAuth identity on Express-owned profiles
alter table public.profiles
  add column if not exists google_sub text;

create unique index if not exists profiles_google_sub_uidx
  on public.profiles (google_sub)
  where google_sub is not null;
