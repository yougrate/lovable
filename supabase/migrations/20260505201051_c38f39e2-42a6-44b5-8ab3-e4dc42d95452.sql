
-- profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  display_name text,
  bio text,
  avatar_url text,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "profiles viewable by authenticated" on public.profiles for select to authenticated using (true);
create policy "users insert own profile" on public.profiles for insert to authenticated with check (auth.uid() = id);
create policy "users update own profile" on public.profiles for update to authenticated using (auth.uid() = id);

-- sessions
create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  category text not null,
  duration_minutes int not null check (duration_minutes > 0),
  notes text,
  image_url text,
  started_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
alter table public.sessions enable row level security;
create policy "sessions viewable by authenticated" on public.sessions for select to authenticated using (true);
create policy "users insert own sessions" on public.sessions for insert to authenticated with check (auth.uid() = user_id);
create policy "users update own sessions" on public.sessions for update to authenticated using (auth.uid() = user_id);
create policy "users delete own sessions" on public.sessions for delete to authenticated using (auth.uid() = user_id);
create index sessions_user_created_idx on public.sessions(user_id, created_at desc);
create index sessions_created_idx on public.sessions(created_at desc);

-- follows
create table public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);
alter table public.follows enable row level security;
create policy "follows viewable by authenticated" on public.follows for select to authenticated using (true);
create policy "users insert own follows" on public.follows for insert to authenticated with check (auth.uid() = follower_id);
create policy "users delete own follows" on public.follows for delete to authenticated using (auth.uid() = follower_id);

-- likes
create table public.likes (
  user_id uuid not null references public.profiles(id) on delete cascade,
  session_id uuid not null references public.sessions(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, session_id)
);
alter table public.likes enable row level security;
create policy "likes viewable by authenticated" on public.likes for select to authenticated using (true);
create policy "users insert own likes" on public.likes for insert to authenticated with check (auth.uid() = user_id);
create policy "users delete own likes" on public.likes for delete to authenticated using (auth.uid() = user_id);

-- profile auto-create trigger
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base_username text;
  final_username text;
  suffix int := 0;
begin
  base_username := lower(regexp_replace(coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)), '[^a-z0-9_]', '', 'g'));
  if base_username is null or base_username = '' then
    base_username := 'user';
  end if;
  final_username := base_username;
  while exists (select 1 from public.profiles where username = final_username) loop
    suffix := suffix + 1;
    final_username := base_username || suffix::text;
  end loop;
  insert into public.profiles (id, username, display_name)
  values (new.id, final_username, coalesce(new.raw_user_meta_data->>'display_name', final_username));
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- storage bucket
insert into storage.buckets (id, name, public) values ('session-images', 'session-images', true);

create policy "session images public read" on storage.objects for select using (bucket_id = 'session-images');
create policy "users upload own session images" on storage.objects for insert to authenticated with check (bucket_id = 'session-images' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "users update own session images" on storage.objects for update to authenticated using (bucket_id = 'session-images' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "users delete own session images" on storage.objects for delete to authenticated using (bucket_id = 'session-images' and auth.uid()::text = (storage.foldername(name))[1]);
