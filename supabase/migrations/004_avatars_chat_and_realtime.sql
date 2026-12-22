-- 1. Add avatar & photo gallery columns to public.profiles (safe to re-run)
alter table public.profiles
  add column if not exists avatar_url text,
  add column if not exists photos text[] not null default '{}';

-- 2. Public Storage bucket for student profile pictures
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do update set public = true;

-- Storage RLS policies (each user can only write inside their own <uid>/ folder)
drop policy if exists "public read avatars" on storage.objects;
create policy "public read avatars"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'avatars');

drop policy if exists "upload own avatar" on storage.objects;
create policy "upload own avatar"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "update own avatar" on storage.objects;
create policy "update own avatar"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "delete own avatar" on storage.objects;
create policy "delete own avatar"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- 3. Real-time private chat table for accepted connections
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  connection_id uuid not null references public.connections(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index if not exists messages_connection_created_idx
  on public.messages (connection_id, created_at asc);

alter table public.messages enable row level security;
grant select, insert on public.messages to authenticated;

drop policy if exists "read messages in accepted connection" on public.messages;
create policy "read messages in accepted connection"
  on public.messages for select to authenticated
  using (
    exists (
      select 1 from public.connections c
      where c.id = messages.connection_id
        and c.status = 'accepted'
        and (c.requester = auth.uid() or c.receiver = auth.uid())
    )
  );

drop policy if exists "send messages in accepted connection" on public.messages;
create policy "send messages in accepted connection"
  on public.messages for insert to authenticated
  with check (
    sender_id = auth.uid()
    and exists (
      select 1 from public.connections c
      where c.id = messages.connection_id
        and c.status = 'accepted'
        and (c.requester = auth.uid() or c.receiver = auth.uid())
    )
  );

-- 4. Enable full replica identity so Realtime DELETE events include composite keys
alter table public.room_ratings replica identity full;
alter table public.room_comment_likes replica identity full;

-- 5. Add live tables to supabase_realtime publication (safe if already added)
do $$
begin
  alter publication supabase_realtime add table public.room_ratings;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.room_comments;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.room_comment_likes;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.messages;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.connections;
exception when duplicate_object then null;
end $$;
