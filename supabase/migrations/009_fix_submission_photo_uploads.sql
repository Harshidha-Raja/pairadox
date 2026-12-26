-- Incremental fix: allow invited property photo uploads under submissions/<code>/
-- for BOTH logged-out (anon) landlords/brokers AND signed-in (authenticated) users
-- opening a valid invite link. Keeps all other bucket restrictions unchanged
-- (no anonymous browsing/listing of pending photos).

drop policy if exists "invited anon upload submission photos" on storage.objects;
drop policy if exists "invited upload submission photos" on storage.objects;

create policy "invited upload submission photos"
  on storage.objects for insert to anon, authenticated
  with check (
    bucket_id = 'listing-photos'
    and (storage.foldername(name))[1] = 'submissions'
    and public.is_valid_submission_invite((storage.foldername(name))[2])
  );
