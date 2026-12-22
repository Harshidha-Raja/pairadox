create table if not exists public.room_ratings (
  room_id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  topic text not null check (topic in ('Food', 'Hygiene', 'Safety')),
  rating integer not null check (rating between 1 and 5),
  updated_at timestamptz not null default now(),
  primary key (room_id, user_id, topic)
);

alter table public.room_ratings enable row level security;
grant select on public.room_ratings to anon, authenticated;
grant insert, update, delete on public.room_ratings to authenticated;

create policy "read all room ratings"
  on public.room_ratings for select to anon, authenticated
  using (true);

create policy "insert own room rating"
  on public.room_ratings for insert to authenticated
  with check (user_id = auth.uid());

create policy "update own room rating"
  on public.room_ratings for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "delete own room rating"
  on public.room_ratings for delete to authenticated
  using (user_id = auth.uid());

create table if not exists public.room_comments (
  id uuid primary key default gen_random_uuid(),
  room_id text not null,
  author_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  edited boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists room_comments_room_id_idx
  on public.room_comments (room_id, created_at desc);

alter table public.room_comments enable row level security;
grant select on public.room_comments to anon, authenticated;
grant insert, update, delete on public.room_comments to authenticated;

create policy "read all room comments"
  on public.room_comments for select to anon, authenticated
  using (true);

create policy "insert own room comment"
  on public.room_comments for insert to authenticated
  with check (author_id = auth.uid());

create policy "update own room comment"
  on public.room_comments for update to authenticated
  using (author_id = auth.uid()) with check (author_id = auth.uid());

create policy "delete own room comment"
  on public.room_comments for delete to authenticated
  using (author_id = auth.uid());

create table if not exists public.room_comment_likes (
  comment_id uuid not null references public.room_comments(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);

alter table public.room_comment_likes enable row level security;
grant select on public.room_comment_likes to anon, authenticated;
grant insert, delete on public.room_comment_likes to authenticated;

create policy "read all comment likes"
  on public.room_comment_likes for select to anon, authenticated
  using (true);

create policy "insert own comment like"
  on public.room_comment_likes for insert to authenticated
  with check (user_id = auth.uid());

create policy "delete own comment like"
  on public.room_comment_likes for delete to authenticated
  using (user_id = auth.uid());
