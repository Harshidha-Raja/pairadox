create table public.connections (
  id uuid primary key default gen_random_uuid(),
  requester uuid not null references auth.users(id) on delete cascade,
  receiver uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','declined')),
  created_at timestamptz not null default now(),
  unique (requester, receiver),
  check (requester <> receiver)
);

alter table public.connections enable row level security;
grant select, insert on public.connections to authenticated;
grant update (status) on public.connections to authenticated;

create policy "see own connections"
  on public.connections for select to authenticated
  using (requester = auth.uid() or receiver = auth.uid());

create policy "send request"
  on public.connections for insert to authenticated
  with check (requester = auth.uid() and status = 'pending');

create policy "receiver answers"
  on public.connections for update to authenticated
  using (receiver = auth.uid()) with check (receiver = auth.uid());

create table public.contacts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  phone text
);

alter table public.contacts enable row level security;
grant select, insert, update on public.contacts to authenticated;

create policy "own or accepted contact"
  on public.contacts for select to authenticated
  using (
    user_id = auth.uid()
    or exists (
      select 1 from public.connections c
      where c.status = 'accepted'
        and ((c.requester = auth.uid() and c.receiver = contacts.user_id)
          or (c.receiver = auth.uid() and c.requester = contacts.user_id))
    )
  );

create policy "insert own contact"
  on public.contacts for insert to authenticated
  with check (user_id = auth.uid());

create policy "update own contact"
  on public.contacts for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
