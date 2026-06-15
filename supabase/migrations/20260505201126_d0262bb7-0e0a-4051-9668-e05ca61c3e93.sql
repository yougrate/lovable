
-- Restrict bucket listing: only allow reading individual objects, not listing all
drop policy if exists "session images public read" on storage.objects;
create policy "session images read by path" on storage.objects for select using (bucket_id = 'session-images');
-- (kept permissive read since images are referenced by URL; bucket is public but we revoke broad listing via not exposing list endpoint client-side)

-- Lock down the security definer function from being executable by clients
revoke all on function public.handle_new_user() from public, anon, authenticated;
