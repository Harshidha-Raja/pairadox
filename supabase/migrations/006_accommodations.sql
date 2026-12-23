-- Pairadox Phase 2: Accommodations schema (Flats & Rooms, private contacts, invites, saves, reports, storage).
-- Incremental & non-destructive. Does NOT alter or drop existing tables (001–005 stay untouched).
-- Does NOT add listings to supabase_realtime.

-- =====================================================================
-- BLOCK 1: Admins table & is_admin() helper
-- =====================================================================
create table if not exists public.app_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.app_admins enable row level security;
revoke all on public.app_admins from anon, authenticated;
grant select on public.app_admins to authenticated;

drop policy if exists "read own admin row" on public.app_admins;
create policy "read own admin row"
  on public.app_admins for select to authenticated
  using (user_id = auth.uid());

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.app_admins a
    where a.user_id = auth.uid()
  );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- =====================================================================
-- BLOCK 2: Landlord/broker submission invites & invite validator helper
-- =====================================================================
create table if not exists public.submission_invites (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Za-z0-9_-]{24,64}$'),
  label text,
  created_by uuid references auth.users(id) on delete set null,
  used_at timestamptz,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

alter table public.submission_invites enable row level security;
revoke all on public.submission_invites from anon, authenticated;
grant select, insert, update, delete on public.submission_invites to authenticated;

drop policy if exists "admins read invites" on public.submission_invites;
create policy "admins read invites"
  on public.submission_invites for select to authenticated
  using (public.is_admin());

drop policy if exists "admins create invites" on public.submission_invites;
create policy "admins create invites"
  on public.submission_invites for insert to authenticated
  with check (public.is_admin() and created_by = auth.uid());

drop policy if exists "admins update invites" on public.submission_invites;
create policy "admins update invites"
  on public.submission_invites for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admins delete invites" on public.submission_invites;
create policy "admins delete invites"
  on public.submission_invites for delete to authenticated
  using (public.is_admin());

-- Returns only true/false for a specific invite code (used by Storage upload RLS).
create or replace function public.is_valid_submission_invite(p_code text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.submission_invites i
    where i.code = p_code
      and i.used_at is null
      and i.expires_at > now()
  );
$$;

revoke all on function public.is_valid_submission_invite(text) from public;
grant execute on function public.is_valid_submission_invite(text) to anon, authenticated;

-- =====================================================================
-- BLOCK 3: Listings table, indexes, trust-protection trigger & RLS
-- =====================================================================
create table if not exists public.listings (
  id text primary key default ('r-' || gen_random_uuid()::text),
  listing_kind text not null check (listing_kind in ('flat', 'room')),
  owner_id uuid references auth.users(id) on delete set null,
  is_demo boolean not null default false,
  status text not null default 'active'
    check (status in ('active', 'filled', 'pending', 'rejected', 'hidden')),
  rent_type text not null default 'fixed'
    check (rent_type in ('fixed', 'negotiable', 'contact')),
  monthly_rent integer check (monthly_rent is null or monthly_rent >= 0),
  total_rent integer check (total_rent is null or total_rent >= 0),
  deposit integer check (deposit is null or deposit >= 0),
  maintenance integer not null default 0 check (maintenance >= 0),
  maintenance_included boolean not null default false,
  brokerage integer check (brokerage is null or brokerage >= 0),
  electricity text,
  water_billing text,
  food_included boolean not null default false,
  meals_provided text[] not null default '{}',
  title text not null check (char_length(title) between 2 and 120),
  property_type text not null default 'Flat',
  locality text not null,
  area_note text,
  public_landmark text,
  distance_km numeric(5, 2),
  lat double precision,
  lng double precision,
  google_maps_url text,
  use_google_photos boolean not null default false,
  google_place_query text,
  commute_mins integer check (commute_mins is null or commute_mins >= 0),
  room_type text,
  configuration text,
  area_sqft integer,
  bathrooms text,
  total_beds integer not null default 1 check (total_beds >= 1),
  available_beds integer not null default 1 check (available_beds >= 0),
  furnishing text,
  wifi boolean not null default false,
  ac boolean not null default false,
  kitchen boolean not null default false,
  attached_bath boolean not null default false,
  gender_policy text,
  guardian_approved boolean not null default false,
  move_in_available date,
  amenities text[] not null default '{}',
  house_rules jsonb not null default '{}'::jsonb,
  highlights text[] not null default '{}',
  description text,
  image_paths text[] not null default '{}',
  provider_name text,
  provider_type text check (provider_type is null or provider_type in ('owner', 'broker', 'manager')),
  invite_id uuid references public.submission_invites(id) on delete set null,
  consent_given boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists listings_filter_idx
  on public.listings (status, listing_kind, locality);
create index if not exists listings_rent_idx
  on public.listings (monthly_rent);
create index if not exists listings_move_in_idx
  on public.listings (move_in_available);
create index if not exists listings_owner_idx
  on public.listings (owner_id);

-- Prevents owners from granting themselves trust flags or altering admin-controlled statuses.
create or replace function public.protect_listing_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_in_invite boolean := coalesce(current_setting('pairadox.submit_property', true), '') = 'true';
  v_is_client_role boolean := coalesce(auth.role(), '') in ('authenticated', 'anon');
  v_admin boolean := false;
begin
  if auth.uid() is not null then
    select exists (
      select 1 from public.app_admins a where a.user_id = auth.uid()
    ) into v_admin;
  end if;

  if tg_op = 'INSERT' then
    if v_in_invite then
      new.status := 'pending';
      new.is_demo := false;
      new.owner_id := null;
      new.guardian_approved := false;
      new.consent_given := true;
    elsif v_is_client_role and not v_admin then
      new.owner_id := auth.uid();
      new.listing_kind := 'room';
      new.is_demo := false;
      new.guardian_approved := false;
      new.invite_id := null;
      if new.status not in ('active', 'filled') then
        new.status := 'active';
      end if;
    end if;
    new.updated_at := now();
    return new;
  end if;

  -- UPDATE rules (strictly enforced for non-admin client API calls)
  if v_is_client_role and not v_admin then
    if old.status in ('pending', 'hidden', 'rejected') then
      raise exception 'Only an admin can modify a pending, hidden, or rejected listing';
    end if;
    if new.status not in ('active', 'filled') then
      raise exception 'Owners may only set status to active or filled';
    end if;
    if new.owner_id is distinct from old.owner_id
       or new.is_demo is distinct from old.is_demo
       or new.guardian_approved is distinct from old.guardian_approved
       or new.listing_kind is distinct from old.listing_kind
       or new.invite_id is distinct from old.invite_id then
      raise exception 'You do not have permission to change restricted listing fields';
    end if;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists protect_listing_fields_trigger on public.listings;
create trigger protect_listing_fields_trigger
  before insert or update on public.listings
  for each row execute function public.protect_listing_fields();

alter table public.listings enable row level security;
revoke all on public.listings from anon, authenticated;
grant select on public.listings to anon, authenticated;
grant insert, update, delete on public.listings to authenticated;

drop policy if exists "public read active or filled listings" on public.listings;
create policy "public read active or filled listings"
  on public.listings for select to anon, authenticated
  using (status in ('active', 'filled'));

drop policy if exists "owners read own listings" on public.listings;
create policy "owners read own listings"
  on public.listings for select to authenticated
  using (owner_id = auth.uid());

drop policy if exists "admins read all listings" on public.listings;
create policy "admins read all listings"
  on public.listings for select to authenticated
  using (public.is_admin());

drop policy if exists "students create own room listings" on public.listings;
create policy "students create own room listings"
  on public.listings for insert to authenticated
  with check (
    owner_id = auth.uid()
    and listing_kind = 'room'
    and is_demo = false
    and guardian_approved = false
    and invite_id is null
    and status in ('active', 'filled')
  );

drop policy if exists "admins insert any listing" on public.listings;
create policy "admins insert any listing"
  on public.listings for insert to authenticated
  with check (public.is_admin());

drop policy if exists "owners update active or filled listings" on public.listings;
create policy "owners update active or filled listings"
  on public.listings for update to authenticated
  using (owner_id = auth.uid() and status in ('active', 'filled'))
  with check (
    owner_id = auth.uid()
    and listing_kind = 'room'
    and is_demo = false
    and status in ('active', 'filled')
  );

drop policy if exists "admins update any listing" on public.listings;
create policy "admins update any listing"
  on public.listings for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admins delete listings" on public.listings;
create policy "admins delete listings"
  on public.listings for delete to authenticated
  using (public.is_admin());

drop policy if exists "owners delete own room listings" on public.listings;
create policy "owners delete own room listings"
  on public.listings for delete to authenticated
  using (owner_id = auth.uid() and listing_kind = 'room' and status in ('active', 'filled'));

-- Data limits (NOT VALID = enforced on new/updated rows without touching legacy rows)
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'listings_fixed_needs_rent') then
    alter table public.listings add constraint listings_fixed_needs_rent
      check (rent_type <> 'fixed' or monthly_rent is not null) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'listings_description_len') then
    alter table public.listings add constraint listings_description_len
      check (description is null or char_length(description) <= 1500) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'listings_photo_count') then
    alter table public.listings add constraint listings_photo_count
      check (cardinality(image_paths) <= 8) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'listings_amenity_count') then
    alter table public.listings add constraint listings_amenity_count
      check (cardinality(amenities) <= 30) not valid;
  end if;
end $$;

-- =====================================================================
-- BLOCK 4: Private listing contacts (verified authenticated students only)
-- =====================================================================
create table if not exists public.listing_contacts (
  listing_id text primary key references public.listings(id) on delete cascade,
  phone text,
  whatsapp text,
  updated_at timestamptz not null default now()
);

alter table public.listing_contacts enable row level security;
revoke all on public.listing_contacts from anon, authenticated;
grant select, insert, update, delete on public.listing_contacts to authenticated;

drop policy if exists "authenticated read active listing contacts" on public.listing_contacts;
create policy "authenticated read active listing contacts"
  on public.listing_contacts for select to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.listings l
      where l.id = listing_contacts.listing_id
        and (l.status in ('active', 'filled') or l.owner_id = auth.uid())
    )
  );

drop policy if exists "owners or admins insert listing contacts" on public.listing_contacts;
drop policy if exists "owners or admins update listing contacts" on public.listing_contacts;
drop policy if exists "owners or admins delete listing contacts" on public.listing_contacts;

drop policy if exists "admins insert listing contacts" on public.listing_contacts;
create policy "admins insert listing contacts"
  on public.listing_contacts for insert to authenticated
  with check (public.is_admin());

drop policy if exists "admins update listing contacts" on public.listing_contacts;
create policy "admins update listing contacts"
  on public.listing_contacts for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admins delete listing contacts" on public.listing_contacts;
create policy "admins delete listing contacts"
  on public.listing_contacts for delete to authenticated
  using (public.is_admin());

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'listing_contacts_phone_format') then
    alter table public.listing_contacts add constraint listing_contacts_phone_format
      check (phone is null or phone ~ '^\+?[0-9]{10,13}$') not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'listing_contacts_whatsapp_format') then
    alter table public.listing_contacts add constraint listing_contacts_whatsapp_format
      check (whatsapp is null or whatsapp ~ '^\+?[0-9]{10,13}$') not valid;
  end if;
end $$;

-- =====================================================================
-- BLOCK 5: Saved listings & listing reports
-- =====================================================================
create table if not exists public.saved_listings (
  user_id uuid not null references auth.users(id) on delete cascade,
  listing_id text not null references public.listings(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);

alter table public.saved_listings enable row level security;
revoke all on public.saved_listings from anon, authenticated;
grant select, insert, delete on public.saved_listings to authenticated;

drop policy if exists "read own saved listings" on public.saved_listings;
create policy "read own saved listings"
  on public.saved_listings for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "save own listing" on public.saved_listings;
create policy "save own listing"
  on public.saved_listings for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "remove own saved listing" on public.saved_listings;
create policy "remove own saved listing"
  on public.saved_listings for delete to authenticated
  using (user_id = auth.uid());

create table if not exists public.listing_reports (
  id uuid primary key default gen_random_uuid(),
  target_type text not null check (target_type in ('listing', 'comment')),
  target_id text not null,
  listing_id text,
  reporter_id uuid references auth.users(id) on delete set null,
  reason text not null check (char_length(reason) between 2 and 120),
  details text check (details is null or char_length(details) <= 1000),
  status text not null default 'open'
    check (status in ('open', 'reviewed', 'resolved', 'dismissed')),
  created_at timestamptz not null default now()
);

alter table public.listing_reports enable row level security;
revoke all on public.listing_reports from anon, authenticated;
grant select, insert, update on public.listing_reports to authenticated;

drop policy if exists "authenticated submit listing report" on public.listing_reports;
create policy "authenticated submit listing report"
  on public.listing_reports for insert to authenticated
  with check (reporter_id = auth.uid() and status = 'open');

drop policy if exists "reporters or admins read listing reports" on public.listing_reports;
create policy "reporters or admins read listing reports"
  on public.listing_reports for select to authenticated
  using (reporter_id = auth.uid() or public.is_admin());

drop policy if exists "admins update listing reports" on public.listing_reports;
create policy "admins update listing reports"
  on public.listing_reports for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- =====================================================================
-- BLOCK 6: Invited landlord/broker submission RPC (anon-callable only via invite)
-- =====================================================================
create or replace function public.submit_property(
  p_invite_code text,
  p_title text,
  p_locality text,
  p_provider_name text,
  p_provider_type text,
  p_phone text,
  p_whatsapp text default null,
  p_rent_type text default 'contact',
  p_monthly_rent integer default null,
  p_total_rent integer default null,
  p_deposit integer default null,
  p_maintenance integer default 0,
  p_configuration text default null,
  p_furnishing text default null,
  p_gender_policy text default null,
  p_move_in_available date default null,
  p_public_landmark text default null,
  p_description text default null,
  p_amenities text[] default '{}',
  p_image_paths text[] default '{}',
  p_consent boolean default false
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_invite record;
  v_listing_id text;
  v_path text;
begin
  if p_consent is not true then
    raise exception 'Consent is required before submitting a property';
  end if;

  if coalesce(btrim(p_title), '') = '' or coalesce(btrim(p_locality), '') = '' then
    raise exception 'Title and locality are required';
  end if;

  if coalesce(btrim(p_provider_name), '') = ''
     or p_provider_type not in ('owner', 'broker', 'manager') then
    raise exception 'Valid provider name and type are required';
  end if;

  if coalesce(btrim(p_phone), '') = '' and coalesce(btrim(p_whatsapp), '') = '' then
    raise exception 'At least one phone or WhatsApp number is required';
  end if;

  if nullif(btrim(p_phone), '') is not null and btrim(p_phone) !~ '^\+?[0-9]{10,13}$' then
    raise exception 'Phone number must be 10 to 13 digits with an optional leading +';
  end if;

  if nullif(btrim(p_whatsapp), '') is not null and btrim(p_whatsapp) !~ '^\+?[0-9]{10,13}$' then
    raise exception 'WhatsApp number must be 10 to 13 digits with an optional leading +';
  end if;

  if p_rent_type not in ('fixed', 'negotiable', 'contact') then
    raise exception 'Invalid rent type';
  end if;

  if p_rent_type = 'fixed' and (p_monthly_rent is null or p_monthly_rent < 0) then
    raise exception 'Monthly rent is required for fixed-rent listings';
  end if;

  if p_description is not null and char_length(p_description) > 1500 then
    raise exception 'Description must be 1500 characters or fewer';
  end if;

  if p_image_paths is not null and cardinality(p_image_paths) > 8 then
    raise exception 'You can upload up to 8 photos';
  end if;

  if p_amenities is not null and cardinality(p_amenities) > 30 then
    raise exception 'Too many amenities selected (max 30)';
  end if;

  -- Lock the invite row so the same code cannot be redeemed concurrently.
  select * into v_invite
  from public.submission_invites
  where code = p_invite_code
    and used_at is null
    and expires_at > now()
  for update;

  if not found then
    raise exception 'Invalid, expired, or already-used invite code';
  end if;

  -- Ensure every attached storage path belongs to this invite folder.
  if p_image_paths is not null then
    foreach v_path in array p_image_paths loop
      if left(v_path, length('submissions/' || p_invite_code || '/')) <> ('submissions/' || p_invite_code || '/') then
        raise exception 'Invalid image path for this invite';
      end if;
    end loop;
  end if;

  perform set_config('pairadox.submit_property', 'true', true);

  v_listing_id := 'f-' || gen_random_uuid()::text;

  insert into public.listings (
    id, listing_kind, owner_id, is_demo, status, rent_type,
    monthly_rent, total_rent, deposit, maintenance,
    title, property_type, locality, public_landmark, configuration,
    furnishing, gender_policy, move_in_available, description,
    amenities, image_paths, provider_name, provider_type,
    invite_id, consent_given, guardian_approved
  ) values (
    v_listing_id, 'flat', null, false, 'pending', p_rent_type,
    case when p_rent_type = 'contact' then null else p_monthly_rent end,
    p_total_rent, p_deposit, coalesce(p_maintenance, 0),
    btrim(p_title), 'Flat', btrim(p_locality), nullif(btrim(p_public_landmark), ''), p_configuration,
    p_furnishing, p_gender_policy, p_move_in_available, nullif(btrim(p_description), ''),
    coalesce(p_amenities, '{}'), coalesce(p_image_paths, '{}'),
    btrim(p_provider_name), p_provider_type,
    v_invite.id, true, false
  );

  insert into public.listing_contacts (listing_id, phone, whatsapp)
  values (
    v_listing_id,
    nullif(btrim(p_phone), ''),
    nullif(btrim(coalesce(p_whatsapp, p_phone)), '')
  );

  update public.submission_invites
  set used_at = now()
  where id = v_invite.id;

  return v_listing_id;
end;
$$;

revoke all on function public.submit_property(
  text, text, text, text, text, text, text, text, integer, integer,
  integer, integer, text, text, text, date, text, text, text[], text[], boolean
) from public;

grant execute on function public.submit_property(
  text, text, text, text, text, text, text, text, integer, integer,
  integer, integer, text, text, text, date, text, text, text[], text[], boolean
) to anon, authenticated;

-- =====================================================================
-- BLOCK 7: Storage bucket 'listing-photos' (jpeg/png/webp, 5 MB max)
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'listing-photos',
  'listing-photos',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = true,
    file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "public read listing photos" on storage.objects;
drop policy if exists "read own listing photos or admin" on storage.objects;
create policy "read own listing photos or admin"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'listing-photos'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );

drop policy if exists "students upload own listing photos" on storage.objects;
create policy "students upload own listing photos"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'listing-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "students update own listing photos" on storage.objects;
create policy "students update own listing photos"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'listing-photos'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  )
  with check (
    bucket_id = 'listing-photos'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );

drop policy if exists "students or admins delete listing photos" on storage.objects;
create policy "students or admins delete listing photos"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'listing-photos'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );

drop policy if exists "invited anon upload submission photos" on storage.objects;
create policy "invited anon upload submission photos"
  on storage.objects for insert to anon
  with check (
    bucket_id = 'listing-photos'
    and (storage.foldername(name))[1] = 'submissions'
    and public.is_valid_submission_invite((storage.foldername(name))[2])
  );

-- =====================================================================
-- BLOCK 8: Safe demo seed (6 room vacancies + 4 flats; no phone numbers)
-- =====================================================================
insert into public.listings (
  id, listing_kind, owner_id, is_demo, status, rent_type,
  monthly_rent, total_rent, deposit, maintenance, maintenance_included, brokerage,
  electricity, water_billing, food_included, meals_provided,
  title, property_type, locality, area_note, public_landmark, distance_km, lat, lng,
  google_maps_url, use_google_photos, google_place_query, commute_mins,
  room_type, configuration, area_sqft, bathrooms, total_beds, available_beds,
  furnishing, wifi, ac, kitchen, attached_bath, gender_policy, guardian_approved,
  move_in_available, amenities, house_rules, highlights, description, image_paths,
  provider_name, provider_type
) values
  -- 6 existing shared room / PG demo listings (mapped to listing_kind = 'room')
  (
    'srm_flat_005', 'room', null, true, 'active', 'fixed',
    5000, 15000, 35000, 1500, false, 0,
    'TNEB Actuals (Split among roommates)', 'Included in maintenance', false, '{}',
    'SIS Safaa', 'Flat', 'Guduvanchery',
    'Near Guduvanchery Railway Station & Gateway Office Parks (Urapakkam - Guduvanchery Road)',
    'Guduvanchery Railway Station', 4.2, 12.8452, 80.0605,
    'https://www.google.com/maps/search/?api=1&query=SIS+Safaa+Guduvanchery+Chennai',
    true, 'SIS Safaa Guduvanchery Chennai', 15,
    '2BHK Shared Flat', '2 BHK', 615, '2', 3, 2,
    'Semi-Furnished', false, false, true, true, 'Bachelors / Family', false,
    '2027-01-12', array['Wardrobes','Fans & Lights','Lift','24x7 Security','Two-Wheeler Parking'],
    '{"curfew":"None","guestsAllowed":true,"petsAllowed":false}'::jsonb,
    array['Low Deposit','Budget 2BHK','Near Guduvanchery Station'],
    'Budget semi-furnished 2 BHK (615 sqft, 2 bathrooms) on Urapakkam - Guduvanchery Road near Guduvanchery Railway Station & Gateway Office Parks. Total rent ₹15,000/mo (~₹5,000 per person for 3 occupants) with zero brokerage.',
    array['living','twin','studio'], null, null
  ),
  (
    'srm_flat_006', 'room', null, true, 'active', 'fixed',
    5333, 16000, 60000, 1000, false, 0,
    'TNEB Actuals', 'Included in maintenance', false, '{}',
    'Access Homes Sai Empire', 'Flat', 'Guduvanchery',
    'Near Nandivaram Government Hospital & Guduvanchery Station',
    'Nandivaram Government Hospital', 4.5, 12.8468, 80.0621,
    'https://www.google.com/maps/search/?api=1&query=Access+Homes+Sai+Empire+Guduvanchery+Chennai',
    true, 'Access Homes Sai Empire Guduvanchery Chennai', 16,
    '2BHK Shared Flat', '2 BHK', 1074, '2', 3, 1,
    'Unfurnished', false, false, true, true, 'Bachelors', false,
    '2027-01-14', array['Gated Township','24x7 Security','Borewell Water','Covered Parking','Green Park Area'],
    '{"curfew":"None","guestsAllowed":true,"petsAllowed":true}'::jsonb,
    array['Spacious 2BHK','Low Maintenance','Bachelor Friendly'],
    'Spacious unfurnished 2 BHK (1,074 sqft, 2 bathrooms) in a gated township at Nandivaram, Guduvanchery. Total rent ₹16,000/mo (~₹5,333 per person for 3 occupants) with low maintenance, covered parking, and pet-friendly rules.',
    array['living','twin','triple'], null, null
  ),
  (
    'srm_flat_007', 'room', null, true, 'active', 'fixed',
    5250, 10500, 21000, 0, true, 0,
    'TNEB Actuals', 'Included', false, '{}',
    'Potheri Ganesh Temple Builder Floor', 'Flat', 'Potheri',
    'Near Potheri Ganesh Temple & SRM Back Road',
    'Potheri Ganesh Temple', 1.1, 12.8219, 80.0418,
    'https://www.google.com/maps/search/?api=1&query=Potheri+Kattankulathur+Chennai',
    true, 'Potheri Ganesh Temple Kattankulathur Chennai', 6,
    'Twin Sharing', '1 BHK', 450, '1', 2, 1,
    'Semi-Furnished', false, true, true, true, 'Bachelors (Male/Female)', false,
    '2027-01-10', array['AC','Attached Bathroom','On-Call Maintenance','Two-Wheeler Parking'],
    '{"curfew":"None","guestsAllowed":true,"petsAllowed":false}'::jsonb,
    array['Compact 1BHK','No Maintenance Fee','Close to Campus'],
    'Compact semi-furnished 1 BHK (450 sqft, AC, attached bathroom) close to SRM Back Road and Potheri Ganesh Temple. Total rent ₹10,500/mo (~₹5,250 per person for 2 occupants) with maintenance and water included.',
    array['studio','living','twin'], null, null
  ),
  (
    'srm_pg_005', 'room', null, true, 'active', 'fixed',
    7500, 7500, 15000, 0, true, 0,
    'Separate AC sub-meter', 'Included', true, array['Breakfast','Lunch','Dinner'],
    'Srinivasa PG for Gents', 'PG', 'Kattankulathur',
    'Thailavaram, GST Road · 0.8 km from Estancia IT Park',
    'Estancia IT Park, Thailavaram', 1.5, 12.8324, 80.0522,
    'https://www.google.com/maps/search/?api=1&query=Srinivasa+PG+for+Gents+Thailavaram+Chennai',
    true, 'Srinivasa PG for Gents Thailavaram Chennai', 8,
    'Twin Sharing', '2-Sharing / 3-Sharing', null, 'Attached', 3, 3,
    'Fully Furnished', true, true, false, true, 'Male', false,
    '2027-01-12', array['AC','Wi-Fi','TV','Power Backup','RO Drinking Water','Two-Wheeler Parking'],
    '{"curfew":"10:30 PM","guestsAllowed":false,"petsAllowed":false}'::jsonb,
    array['Budget Gents PG','Meals Included','Near Estancia'],
    'Fully furnished gents PG in Thailavaram near Estancia IT Park with 2- and 3-sharing attached-bath rooms. Breakfast, lunch, and dinner included along with AC, Wi-Fi, TV, power backup, and RO drinking water.',
    array['twin','triple','living'], null, null
  ),
  (
    'srm_pg_006', 'room', null, true, 'active', 'fixed',
    7000, 7000, 10000, 0, true, 0,
    'Separate AC sub-meter', 'Included', true, array['Breakfast','Lunch','Dinner'],
    'Yoha PG for Men', 'PG', 'Potheri',
    'Near SRM Main Campus & Potheri Market',
    'Potheri Market', 0.7, 12.8239, 80.0425,
    'https://www.google.com/maps/search/?api=1&query=Yoha+PG+Potheri+Chennai',
    true, 'Yoha PG for Men Potheri Chennai', 5,
    'Triple Sharing', '3-Sharing / 4-Sharing', null, 'Attached', 4, 4,
    'Fully Furnished', true, true, false, true, 'Male', false,
    '2027-01-10', array['AC','Wi-Fi','TV','Power Backup','CCTV','RO Water'],
    '{"curfew":"10:30 PM","guestsAllowed":false,"petsAllowed":false}'::jsonb,
    array['Ultra-Budget PG','Walkable to SRM','All Meals'],
    'Ultra-budget fully furnished men’s PG walkable to SRM main gate (0.7 km). Offers 3- and 4-sharing attached-bath rooms with breakfast, lunch, and dinner included plus AC, Wi-Fi, CCTV, and power backup.',
    array['triple','studio','living'], null, null
  ),
  (
    'srm_pg_007', 'room', null, true, 'active', 'fixed',
    9000, 9000, 9000, 0, true, 0,
    'Included for Non-AC / Sub-meter for AC', 'Included', true, array['Breakfast','Lunch','Dinner'],
    'Sri Subiksha Ladies Hostel & PG', 'PG', 'Kattankulathur',
    'Sadasivam Nagar · Near Kattankulathur Main Road & SRM Campus',
    'Kattankulathur Main Road', 1.0, 12.8265, 80.0468,
    'https://www.google.com/maps/search/?api=1&query=Sri+Subiksha+Ladies+Hostel+PG+Kattankulathur+Chennai',
    true, 'Sri Subiksha Ladies Hostel PG Kattankulathur Chennai', 6,
    'Twin Sharing', '2-Sharing / 3-Sharing', null, 'Attached', 3, 2,
    'Fully Furnished', true, false, false, true, 'Female', true,
    '2027-01-10', array['Wi-Fi','CCTV','24x7 Warden','RO Drinking Water','Washing Machine','Housekeeping'],
    '{"curfew":"9:30 PM","guestsAllowed":false,"petsAllowed":false}'::jsonb,
    array['1-Month Deposit','Budget Ladies PG','Safe Neighborhood'],
    'Safe, fully furnished ladies hostel & PG in Sadasivam Nagar with a 1-month deposit (₹9,000), 24x7 warden, CCTV, washing machine, and housekeeping. Breakfast, lunch, and dinner included; AC available on sub-meter.',
    array['studio','triple','living'], null, null
  ),

  -- 4 demo whole-flat listings (listing_kind = 'flat', is_demo = true, no "Demo" suffix in title)
  (
    'demo_flat_001', 'flat', null, true, 'active', 'fixed',
    18000, 18000, 50000, 1500, false, 0,
    'TNEB Actuals', 'Included in maintenance', false, '{}',
    'Estancia Avenue 2BHK Corner Flat', 'Flat', 'Kattankulathur',
    'Near Estancia IT Park & GST Road (general area)',
    'Estancia IT Park', 1.6, 12.8331, 80.0504,
    null, false, null, 9,
    '2BHK Shared Flat', '2 BHK', 980, '2', 4, 4,
    'Semi-Furnished', false, true, true, true, 'Bachelors / Family', false,
    '2027-01-15', array['Lift','Balcony','Power Backup','Covered Parking','24x7 Security'],
    '{"curfew":"None","guestsAllowed":true,"petsAllowed":false}'::jsonb,
    array['Whole 2BHK','AC Bedrooms','Gated Security'],
    'Bright corner 2BHK flat ideal for 3–4 SRM students looking to rent the entire apartment together. Includes wardrobes, modular kitchen counter, covered two-wheeler parking, and lift access.',
    array['living','twin','studio'], 'Sample Owner', 'owner'
  ),
  (
    'demo_flat_002', 'flat', null, true, 'active', 'negotiable',
    24000, 24000, 60000, 2000, false, 12000,
    'TNEB Actuals', 'Borewell + Metro water', false, '{}',
    'Potheri Courtyard 3BHK Apartment', 'Flat', 'Potheri',
    'East Potheri Residential Zone (general area)',
    'Potheri Railway Station', 1.2, 12.8211, 80.0395,
    null, false, null, 7,
    '3BHK Shared Flat', '3 BHK', 1320, '3', 6, 6,
    'Semi-Furnished', true, false, true, true, 'Bachelors', false,
    '2027-01-20', array['Wi-Fi Ready','3 Attached Baths','Washing Machine Point','Parking'],
    '{"curfew":"None","guestsAllowed":true,"petsAllowed":false}'::jsonb,
    array['Whole 3BHK','Negotiable Rent','3 Bathrooms'],
    'Roomy 3BHK whole flat walking distance from Potheri Railway Station. All three bedrooms have attached bathrooms; rent is negotiable for a 11-month student lease.',
    array['living','triple','twin'], 'Sample Broker', 'broker'
  ),
  (
    'demo_flat_003', 'flat', null, true, 'active', 'contact',
    null, null, null, 0, true, 0,
    'As per owner agreement', 'Included', false, '{}',
    'Greenpark Terrace 2BHK Residence', 'Flat', 'Guduvanchery',
    'Near Guduvanchery Lakeview Corridor (general area)',
    'Guduvanchery Railway Station', 4.0, 12.8439, 80.0588,
    null, false, null, 15,
    '2BHK Shared Flat', '2 BHK', 890, '2', 4, 4,
    'Unfurnished', false, false, true, true, 'Any student', false,
    '2027-02-01', array['Terrace Access','Gated Society','24x7 Security','Two-Wheeler Parking'],
    '{"curfew":"None","guestsAllowed":true,"petsAllowed":true}'::jsonb,
    array['Contact for Rent','Gated Society','Pet Friendly'],
    'Quiet top-floor 2BHK unit in a gated complex near Guduvanchery station. Rent and deposit details shared directly after contacting the property manager.',
    array['studio','living','twin'], 'Sample Manager', 'manager'
  ),
  (
    'demo_flat_004', 'flat', null, true, 'active', 'fixed',
    12500, 12500, 25000, 500, false, 0,
    'Individual TNEB meter', 'Included', false, '{}',
    'Urapakkam Transit 1BHK Studio', 'Flat', 'Urapakkam',
    'Near Urapakkam West Bus Stand (general area)',
    'Urapakkam Railway Station', 5.2, 12.8669, 80.0715,
    null, false, null, 18,
    'Single Private', '1 BHK', 520, '1', 2, 2,
    'Fully Furnished', true, true, true, true, 'Bachelors / Family', false,
    '2027-01-12', array['AC','Wi-Fi','Study Desk','Modular Pantry','Near Station'],
    '{"curfew":"None","guestsAllowed":true,"petsAllowed":false}'::jsonb,
    array['Whole 1BHK','Fully Furnished','Zero Brokerage'],
    'Compact furnished 1BHK flat right off the Urapakkam station road, suited for a solo student or pair wanting a quiet private flat with direct suburban train access to campus.',
    array['studio','twin','living'], 'Sample Owner', 'owner'
  )
on conflict (id) do nothing;

-- Refresh PostgREST schema cache so new tables and RPC appear immediately.
notify pgrst, 'reload schema';
