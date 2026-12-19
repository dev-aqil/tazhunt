-- TazHunt additive migration for public event ingestion pipeline (issue #18)
-- Keeps 0001_initial_schema.sql and 0002_api_permissions_and_event_lifecycle.sql untouched.
-- Imported events ALWAYS enter as status = 'draft' and never imply verification or confirmation.

alter table public.events
  add column if not exists source_type text
    check (source_type is null or source_type in ('organizer', 'facebook_page', 'facebook_url_og', 'wordpress_json', 'telegram_public', 'ical', 'rss', 'poster_ai')),
  add column if not exists source_url text,
  add column if not exists source_hash text,
  add column if not exists retrieved_at timestamptz;

create unique index if not exists idx_events_source_hash_unique
  on public.events (source_hash)
  where source_hash is not null;

-- Track each ingestion run for observability (last successful run + per-source errors)
create table if not exists public.ingestion_runs (
  id uuid primary key default gen_random_uuid(),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  status text not null default 'running'
    check (status in ('running', 'succeeded', 'partial', 'failed')),
  sources_total integer not null default 0,
  sources_succeeded integer not null default 0,
  sources_failed integer not null default 0,
  items_discovered integer not null default 0,
  items_inserted integer not null default 0,
  items_deduplicated integer not null default 0,
  errors jsonb not null default '[]'::jsonb
);

create index if not exists idx_ingestion_runs_started_at
  on public.ingestion_runs (started_at desc);

alter table public.ingestion_runs enable row level security;

-- Authenticated organizers can read ingestion health; writes use server/service role only.
create policy "ingestion_runs_authenticated_read"
  on public.ingestion_runs for select
  to authenticated
  using (true);
