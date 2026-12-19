-- Explicit Data API privileges and database-owned event lifecycle.
-- Apply after 0001_initial_schema.sql (safe for installations that have already run 0001).

revoke all privileges on table public.organizations, public.organization_members,
  public.venues, public.events, public.saved_events from public, anon, authenticated;
revoke select (confirmed_by) on public.events from public, anon, authenticated;
revoke insert (confirmed_by, last_confirmed_at), update (confirmed_by, last_confirmed_at, status)
  on public.events from public, anon, authenticated;

grant select on public.organizations, public.venues to anon, authenticated;
grant select on public.organization_members to authenticated;
grant select (
  id, organization_id, venue_id, title, speaker, topic, description,
  starts_at, ends_at, poster_url, status, last_confirmed_at, updated_at, created_at
) on public.events to anon, authenticated;
grant insert (
  organization_id, venue_id, title, speaker, topic, description,
  starts_at, ends_at, poster_url
) on public.events to authenticated;
grant update (
  venue_id, title, speaker, topic, description, starts_at, ends_at, poster_url
) on public.events to authenticated;
grant select, insert, delete on public.saved_events to authenticated;
grant select, insert, update, delete on public.organizations, public.organization_members,
  public.venues, public.events, public.saved_events to service_role;

revoke execute on function public.is_org_member(uuid) from public, anon;
grant execute on function public.is_org_member(uuid) to authenticated, service_role;

-- A change to the schedule, title, speaker or venue invalidates current confirmation.
-- Database administrators can seed or maintain historical/demo rows without a user JWT.
create or replace function public.mark_event_changed()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is not null
    and old.status in ('published', 'confirmed')
    and (
      new.venue_id is distinct from old.venue_id
      or new.title is distinct from old.title
      or new.speaker is distinct from old.speaker
      or new.starts_at is distinct from old.starts_at
      or new.ends_at is distinct from old.ends_at
    )
  then
    new.status := 'changed';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_events_mark_changed on public.events;
create trigger trg_events_mark_changed
  before update on public.events
  for each row execute function public.mark_event_changed();

-- This is the only status write path exposed to authenticated clients. Locking the
-- row and checking its version prevents stale edits/actions from undoing cancellation.
create or replace function public.apply_event_action(
  target_event_id uuid,
  requested_action text,
  expected_updated_at timestamptz
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_event public.events%rowtype;
  caller_id uuid := auth.uid();
  next_status text;
begin
  if caller_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select * into current_event
    from public.events
    where id = target_event_id
    for update;

  if not found or not public.is_org_member(current_event.organization_id) then
    raise exception 'Event access denied' using errcode = '42501';
  end if;

  if current_event.updated_at is distinct from expected_updated_at then
    return false;
  end if;

  if requested_action = 'publish' and current_event.status = 'draft' then
    next_status := 'published';
  elsif requested_action = 'confirm' and current_event.status in ('published', 'confirmed', 'changed') then
    next_status := 'confirmed';
  elsif requested_action = 'cancel' and current_event.status in ('published', 'confirmed', 'changed') then
    next_status := 'cancelled';
  else
    return false;
  end if;

  update public.events
    set status = next_status,
        last_confirmed_at = case when requested_action = 'confirm'
          then pg_catalog.clock_timestamp() else current_event.last_confirmed_at end,
        confirmed_by = case when requested_action = 'confirm'
          then caller_id else current_event.confirmed_by end
    where id = target_event_id;

  return true;
end;
$$;

revoke execute on function public.apply_event_action(uuid, text, timestamptz)
  from public, anon, authenticated;
grant execute on function public.apply_event_action(uuid, text, timestamptz) to authenticated;

-- The poster bucket may be public for viewing, but only organizers should upload.
drop policy if exists "posters_authenticated_upload" on storage.objects;
drop policy if exists "posters_organizer_upload" on storage.objects;
create policy "posters_organizer_upload"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'posters'
    and exists (
      select 1 from public.organization_members m where m.user_id = auth.uid()
    )
  );

update storage.buckets
  set file_size_limit = 8388608,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
  where id = 'posters';
