-- Pairadox Phase 8: SRM hostel/flat vacancy fields & freshness tracking.
-- Named 008 because 007_flats_pipeline_fields.sql already exists (no earlier files edited).
-- Incremental & non-destructive. Keeps all existing constraints and protect_listing_fields() intact.

-- =====================================================================
-- BLOCK 1: Add SRM vacancy columns to public.listings
-- =====================================================================
alter table public.listings
  add column if not exists building_name text
    check (building_name is null or char_length(building_name) <= 100),
  add column if not exists sharing_type text
    check (sharing_type is null or sharing_type in ('single', 'two_sharing', 'three_sharing', 'full_flat')),
  add column if not exists brokerage_per_person integer
    check (brokerage_per_person is null or brokerage_per_person >= 0),
  add column if not exists availability_label text
    check (availability_label is null or availability_label in ('immediate', 'this_month', 'may_june', 'custom')),
  add column if not exists preferred_year text
    check (preferred_year is null or char_length(preferred_year) <= 40),
  add column if not exists last_confirmed_at timestamptz not null default now();

-- =====================================================================
-- BLOCK 2: Helpful indexes for filtering & 30-day freshness queries
-- =====================================================================
create index if not exists listings_freshness_idx
  on public.listings (status, listing_kind, last_confirmed_at);

create index if not exists listings_building_idx
  on public.listings (building_name);

create index if not exists listings_sharing_idx
  on public.listings (sharing_type);

create index if not exists listings_avail_idx
  on public.listings (availability_label);

-- =====================================================================
-- BLOCK 3: Reload PostgREST schema cache
-- =====================================================================
notify pgrst, 'reload schema';
