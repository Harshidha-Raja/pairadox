-- These are the only new public fields. Contact details, age, etc. stay private.
-- Reuse the existing owner-only update and active profile read policies.
alter table public.profiles
  add column if not exists gender text check (gender in ('male', 'female')),
  add column if not exists languages text[] not null default '{}'
    check (cardinality(languages) <= 40);

-- Bring across choices saved while the frontend was ahead of this migration.
update public.profiles p
set gender = case
      when u.raw_user_meta_data->'pairadox_profile'->>'gender' in ('male', 'female')
        then u.raw_user_meta_data->'pairadox_profile'->>'gender'
      else null end,
    languages = array(
      select left(btrim(lang), 40)
      from jsonb_array_elements_text(u.raw_user_meta_data->'pairadox_profile'->'languages') as langs(lang)
      where btrim(lang) <> ''
      limit 40
    )
from auth.users u
where p.id = u.id
  and p.gender is null and cardinality(p.languages) = 0
  and jsonb_typeof(u.raw_user_meta_data->'pairadox_profile'->'languages') = 'array';

notify pgrst, 'reload schema';
