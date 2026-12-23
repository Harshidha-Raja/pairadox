-- Pairadox Phase 5: Flats pipeline additions (rejection reason, private provider email, address support).
-- Incremental & non-destructive to table data. Does NOT edit migrations 001–006.

alter table public.listings
  add column if not exists rejection_reason text
    check (rejection_reason is null or char_length(rejection_reason) <= 500);

alter table public.listing_contacts
  add column if not exists email text
    check (email is null or char_length(email) <= 160);

-- Remove the previous 21-arg signature so PostgREST never hits an ambiguous overload (PGRST203).
drop function if exists public.submit_property(
  text, text, text, text, text, text, text, text, integer, integer,
  integer, integer, text, text, text, date, text, text, text[], text[], boolean
);

create or replace function public.submit_property(
  p_invite_code text,
  p_title text,
  p_locality text,
  p_provider_name text,
  p_provider_type text,
  p_phone text,
  p_whatsapp text default null,
  p_email text default null,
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
  p_address text default null,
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

  if p_email is not null and char_length(btrim(p_email)) > 160 then
    raise exception 'Email must be 160 characters or fewer';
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

  select * into v_invite
  from public.submission_invites
  where code = p_invite_code
    and used_at is null
    and expires_at > now()
  for update;

  if not found then
    raise exception 'Invalid, expired, or already-used invite code';
  end if;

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
    title, property_type, locality, area_note, public_landmark, configuration,
    furnishing, gender_policy, move_in_available, description,
    amenities, image_paths, provider_name, provider_type,
    invite_id, consent_given, guardian_approved
  ) values (
    v_listing_id, 'flat', null, false, 'pending', p_rent_type,
    case when p_rent_type = 'contact' then null else p_monthly_rent end,
    p_total_rent, p_deposit, coalesce(p_maintenance, 0),
    btrim(p_title), 'Flat', btrim(p_locality),
    nullif(btrim(p_address), ''),
    nullif(btrim(p_public_landmark), ''),
    p_configuration, p_furnishing, p_gender_policy, p_move_in_available,
    nullif(btrim(p_description), ''),
    coalesce(p_amenities, '{}'), coalesce(p_image_paths, '{}'),
    btrim(p_provider_name), p_provider_type,
    v_invite.id, true, false
  );

  insert into public.listing_contacts (listing_id, phone, whatsapp, email)
  values (
    v_listing_id,
    nullif(btrim(p_phone), ''),
    nullif(btrim(coalesce(p_whatsapp, p_phone)), ''),
    nullif(btrim(p_email), '')
  );

  update public.submission_invites
  set used_at = now()
  where id = v_invite.id;

  return v_listing_id;
end;
$$;

revoke all on function public.submit_property(
  text, text, text, text, text, text, text, text, text, integer, integer,
  integer, integer, text, text, text, date, text, text, text, text[], text[], boolean
) from public;

grant execute on function public.submit_property(
  text, text, text, text, text, text, text, text, text, integer, integer,
  integer, integer, text, text, text, date, text, text, text, text[], text[], boolean
) to anon, authenticated;

notify pgrst, 'reload schema';
