sql
```sql
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'New student',
  stickers text[] not null default '{}',
  note text check (char_length(note) <= 120),
  paused boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
grant select, insert, update on public.profiles to authenticated;

create policy "read active profiles or own"
  on public.profiles for select to authenticated
  using (paused = false or id = auth.uid());

create policy "insert own profile"
  on public.profiles for insert to authenticated
  with check (id = auth.uid());

create policy "update own profile"
  on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
```



sql
```sql
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', 'New student'));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
```

sql
```sql
create or replace function public.enforce_srm_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email is null or lower(new.email) not like '%@srmist.edu.in' then
    raise exception 'Only SRM email addresses can sign up';
  end if;
  return new;
end;
$$;

create trigger enforce_srm_email_trigger
  before insert on auth.users
  for each row execute function public.enforce_srm_email();
```
