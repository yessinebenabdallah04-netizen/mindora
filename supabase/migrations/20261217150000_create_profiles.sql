-- MINDORA Phase 2: user profiles
--
-- One row per Supabase Auth user, holding display data only.
-- Credentials stay in auth.users (managed by Supabase Auth): this table never stores passwords,
-- and email is read from the session instead of being duplicated here.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  first_name text not null check (char_length(btrim(first_name)) between 1 and 50),
  last_name text not null check (char_length(btrim(last_name)) between 1 and 50),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is 'Public profile of each MINDORA user. Readable and editable only by its owner (RLS).';

-- Row Level Security: a user can only see, create and change their own row.
alter table public.profiles enable row level security;

drop policy if exists "Profiles are readable by their owner" on public.profiles;
create policy "Profiles are readable by their owner"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Profiles can be created by their owner" on public.profiles;
create policy "Profiles can be created by their owner"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "Profiles are editable by their owner" on public.profiles;
create policy "Profiles are editable by their owner"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- No delete policy: rows are removed only when the auth user is deleted (on delete cascade).

-- Least privilege: anonymous visitors get nothing; signed-in users only what the policies allow.
revoke all on table public.profiles from anon;
revoke all on table public.profiles from authenticated;
grant select, insert on table public.profiles to authenticated;
grant update (first_name, last_name) on table public.profiles to authenticated;

-- Keep updated_at current on every change.
create or replace function public.set_profiles_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_profiles_updated_at();

-- Create the profile automatically when someone signs up. The app sends first_name and last_name
-- as sign-up metadata; they are trimmed and capped so the check constraints always hold.
-- security definer is needed to write to public.profiles from the auth schema trigger;
-- an empty search_path prevents object shadowing.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  given_first text := left(btrim(coalesce(new.raw_user_meta_data ->> 'first_name', '')), 50);
  given_last text := left(btrim(coalesce(new.raw_user_meta_data ->> 'last_name', '')), 50);
begin
  insert into public.profiles (id, first_name, last_name)
  values (
    new.id,
    case when given_first = '' then 'MINDORA' else given_first end,
    case when given_last = '' then 'User' else given_last end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
