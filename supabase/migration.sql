-- User-owned preferences and bookmarks, accessed using the authenticated client.
create table if not exists public.profiles (
 id uuid primary key references auth.users on delete cascade,
 settings jsonb not null default '{}'::jsonb check(jsonb_typeof(settings)='object' and octet_length(settings::text)<=100000),
 created_at timestamptz default now(), updated_at timestamptz default now()
);
alter table public.profiles enable row level security;
create policy own_profile on public.profiles for all to authenticated using ((select auth.uid())=id) with check ((select auth.uid())=id);
create function public.delete_account() returns void language sql security definer set search_path='' as $$
 delete from auth.users where id=(select auth.uid());
$$;
revoke all on function public.delete_account() from public,anon;
grant execute on function public.delete_account() to authenticated;
do $m$
declare t text;
begin
foreach t in array array['favorite_drivers','favorite_constructors','favorite_circuits','favorite_races','saved_comparisons','saved_simulations','notification_preferences','race_reminders'] loop
execute format('create table public.%I (user_id uuid references auth.users(id) on delete cascade, slug text not null, metadata jsonb, created_at timestamptz default now(), updated_at timestamptz default now(), primary key(user_id,slug))',t);
execute format('alter table public.%I enable row level security',t);
execute format('create policy own_entries on public.%I for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id)',t);
end loop;
end $m$;
create table public.asset_metadata (slug text primary key, attribution jsonb not null, created_at timestamptz default now(),updated_at timestamptz default now());
alter table public.asset_metadata enable row level security;
create policy public_attribution on public.asset_metadata for select using (true);
