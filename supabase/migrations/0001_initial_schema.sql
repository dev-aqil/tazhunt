-- TazHunt initial schema for managed Supabase PostgreSQL (issue #7)
-- Contract reference: context.md §12.2 and lib/contracts.ts

create extension if not exists pgcrypto;

-- 1. Organizations (verification flag is strictly separate from event confirmation)
create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) > 0),
  verified boolean not null default false,
  created_at timestamptz not null default now()
);

-- 2. Organization membership (maps Supabase Auth users to organizations)
create table if not exists public.organization_members (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'editor' check (role in ('admin', 'editor')),
  created_at timestamptz not null default now(),
  primary key (organization_id, user_id)
);

-- 3. Venues (mosques, surau, campus halls)
create table if not exists public.venues (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) > 0),
  address text not null check (char_length(trim(address)) > 0),
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  photo_url text,
  created_at timestamptz not null default now()
);

-- 4. Events
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  venue_id uuid not null references public.venues(id) on delete restrict,
  title text not null check (char_length(trim(title)) > 0),
  speaker text,
  topic text,
  description text,
  starts_at timestamptz not null,
  ends_at timestamptz,
  poster_url text,
  status text not null default 'draft'
    check (status in ('draft', 'published', 'confirmed', 'changed', 'cancelled', 'completed')),
  last_confirmed_at timestamptz,
  confirmed_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint events_ends_after_starts check (ends_at is null or ends_at > starts_at)
);

-- 5. Saved events (user intent/bookmark — NOT a seat reservation or attendance proof)
create table if not exists public.saved_events (
  user_id uuid not null references auth.users(id) on delete cascade,
  event_id uuid not null references public.events(id) on delete cascade,
  saved_at timestamptz not null default now(),
  primary key (user_id, event_id)
);

-- Indexes for discovery, organizer dashboard, and saved events queries
create index if not exists idx_events_status_starts_at on public.events (status, starts_at);
create index if not exists idx_events_org_starts_at on public.events (organization_id, starts_at);
create index if not exists idx_events_venue_id on public.events (venue_id);
create index if not exists idx_saved_events_user_id on public.saved_events (user_id, saved_at desc);
create index if not exists idx_org_members_user_id on public.organization_members (user_id);

-- Auto-update updated_at on events
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_events_updated_at on public.events;
create trigger trg_events_updated_at
  before update on public.events
  for each row
  execute function public.set_updated_at();

-- Helper: check if the current authenticated user belongs to an organization
create or replace function public.is_org_member(target_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.organization_members m
    where m.organization_id = target_org_id
      and m.user_id = auth.uid()
  );
$$;

-- Enable Row Level Security on every browser-accessible table
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.venues enable row level security;
alter table public.events enable row level security;
alter table public.saved_events enable row level security;

-- organizations: public read for discovery; no direct browser writes
create policy "organizations_public_read"
  on public.organizations for select
  using (true);

-- organization_members: users can see only their own memberships
create policy "org_members_self_read"
  on public.organization_members for select
  to authenticated
  using (user_id = auth.uid());

-- venues: public read for discovery and organizer venue picker
create policy "venues_public_read"
  on public.venues for select
  using (true);

-- events: public can read non-draft events; org members can read all their org's events
create policy "events_public_read"
  on public.events for select
  using (status <> 'draft');

create policy "events_org_member_read"
  on public.events for select
  to authenticated
  using (public.is_org_member(organization_id));

-- events: org members can insert drafts for their own org only
create policy "events_org_member_insert"
  on public.events for insert
  to authenticated
  with check (
    public.is_org_member(organization_id)
    and status = 'draft'
  );

-- events: org members can update events belonging to their own org only
create policy "events_org_member_update"
  on public.events for update
  to authenticated
  using (public.is_org_member(organization_id))
  with check (public.is_org_member(organization_id));

-- saved_events: authenticated users manage only their own saved events
create policy "saved_events_self_select"
  on public.saved_events for select
  to authenticated
  using (user_id = auth.uid());

create policy "saved_events_self_insert"
  on public.saved_events for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.events e
      where e.id = event_id and e.status <> 'draft'
    )
  );

create policy "saved_events_self_delete"
  on public.saved_events for delete
  to authenticated
  using (user_id = auth.uid());

-- Storage bucket for event posters (public read, authenticated upload)
insert into storage.buckets (id, name, public)
values ('posters', 'posters', true)
on conflict (id) do nothing;

create policy "posters_public_read"
  on storage.objects for select
  using (bucket_id = 'posters');

create policy "posters_authenticated_upload"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'posters');
