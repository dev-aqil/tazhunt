-- TazHunt DEMO seed data (issue #7)
-- Clearly labelled demo records centered around IIUM Gombak / Taman Melati campus area (Kuala Lumpur).
-- Safe to re-run (idempotent via fixed UUIDs and ON CONFLICT DO UPDATE).

-- 2 demo organizations: 1 verified mosque committee, 1 unverified student society
-- (Demonstrates separation between organization.verified and event.status / last_confirmed_at.)
insert into public.organizations (id, name, verified) values
  ('11111111-1111-4111-8111-111111111101', '[DEMO] Masjid Al-Ikhlas Gombak Committee', true),
  ('11111111-1111-4111-8111-111111111102', '[DEMO] Kampus Youth Islamic Circle', false)
on conflict (id) do update set
  name = excluded.name,
  verified = excluded.verified;

-- 4 demo venues near one campus area (IIUM Gombak & surrounding community)
insert into public.venues (id, name, address, latitude, longitude, photo_url) values
  (
    '22222222-2222-4222-8222-222222222201',
    '[DEMO] Masjid Sultan Haji Ahmad Shah (SHAS)',
    'Jalan Gombak, 53100 Kuala Lumpur',
    3.2508,
    101.7346,
    null
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    '[DEMO] Surau Al-Hidayah Taman Melati',
    'Jalan Taman Melati 1, 53100 Kuala Lumpur',
    3.2204,
    101.7219,
    null
  ),
  (
    '22222222-2222-4222-8222-222222222203',
    '[DEMO] Masjid Al-Muttaqin Wangsa Melawati',
    'Jalan Wangsa Melawati 1, 53300 Kuala Lumpur',
    3.2145,
    101.7418,
    null
  ),
  (
    '22222222-2222-4222-8222-222222222204',
    '[DEMO] Dewan Kuliah Utama (Campus Hall)',
    'Kampus Gombak, 53100 Kuala Lumpur',
    3.2535,
    101.7372,
    null
  )
on conflict (id) do update set
  name = excluded.name,
  address = excluded.address,
  latitude = excluded.latitude,
  longitude = excluded.longitude,
  photo_url = excluded.photo_url;

-- 8 demo events spanning mixed states (confirmed, published, changed, cancelled, draft, completed)
insert into public.events (
  id, organization_id, venue_id, title, speaker, topic, description,
  starts_at, ends_at, poster_url, status, last_confirmed_at, confirmed_by
) values
  (
    '33333333-3333-4333-8333-333333333301',
    '11111111-1111-4111-8111-111111111101',
    '22222222-2222-4222-8222-222222222201',
    '[DEMO] Kuliah Maghrib: Adab dalam Menuntut Ilmu',
    'Ustaz Ahmad Firdaus',
    'Adab & Akhlak',
    'Evening reminder after Maghrib on sincerity, humility, and balancing university studies with seeking sacred knowledge.',
    now() + interval '6 hours',
    now() + interval '7 hours 30 minutes',
    null,
    'confirmed',
    now() - interval '2 hours',
    null
  ),
  (
    '33333333-3333-4333-8333-333333333302',
    '11111111-1111-4111-8111-111111111101',
    '22222222-2222-4222-8222-222222222202',
    '[DEMO] Tafsir Surah Al-Kahfi (Siri 4)',
    'Ustaz Muhammad Hakim',
    'Tafsir',
    'Practical lessons from the story of Ashabul Kahfi for young Muslims navigating modern campus life.',
    now() + interval '1 day 7 hours',
    now() + interval '1 day 8 hours 30 minutes',
    null,
    'published',
    null,
    null
  ),
  (
    '33333333-3333-4333-8333-333333333303',
    '11111111-1111-4111-8111-111111111102',
    '22222222-2222-4222-8222-222222222204',
    '[DEMO] Youth Forum: Mental Resilience & Tawakkul',
    'Ustazah Nurul Aina',
    'Youth & Wellbeing',
    'Interactive Q&A session for university students on handling academic stress with spiritual grounding.',
    now() + interval '2 days 8 hours',
    now() + interval '2 days 10 hours',
    null,
    'confirmed',
    now() - interval '5 hours',
    null
  ),
  (
    '33333333-3333-4333-8333-333333333304',
    '11111111-1111-4111-8111-111111111101',
    '22222222-2222-4222-8222-222222222203',
    '[DEMO] Fiqh Solat Musafir untuk Pelajar',
    'Ustaz Zulkifli Rahman',
    'Fiqh',
    'Room moved to main prayer hall; please recheck arrival time. Covers jama and qasar rulings for weekend travel.',
    now() + interval '3 days 6 hours',
    now() + interval '3 days 7 hours 30 minutes',
    null,
    'changed',
    now() - interval '1 day 12 hours',
    null
  ),
  (
    '33333333-3333-4333-8333-333333333305',
    '11111111-1111-4111-8111-111111111101',
    '22222222-2222-4222-8222-222222222202',
    '[DEMO] Tazkirah Subuh: Menjaga Masa Muda',
    'Ustaz Farhan Ismail',
    'Spirituality',
    'Cancelled due to speaker emergency. Saved attendees should see cancellation overriding prior confirmation.',
    now() + interval '1 day 1 hour',
    now() + interval '1 day 2 hours',
    null,
    'cancelled',
    now() - interval '1 day',
    null
  ),
  (
    '33333333-3333-4333-8333-333333333306',
    '11111111-1111-4111-8111-111111111102',
    '22222222-2222-4222-8222-222222222204',
    '[DEMO] Sirah Nabawiyah: Strategy & Brotherhood in Madinah',
    'Ustaz Syafiq Azman',
    'Sirah',
    'Unconfirmed community listing awaiting organizer verification before the weekend.',
    now() + interval '4 days 9 hours',
    now() + interval '4 days 10 hours 30 minutes',
    null,
    'published',
    null,
    null
  ),
  (
    '33333333-3333-4333-8333-333333333307',
    '11111111-1111-4111-8111-111111111101',
    '22222222-2222-4222-8222-222222222201',
    '[DEMO] Draft: Bengkel Tajwid Mingguan (Private Draft)',
    'Ustaz Danial Yusof',
    'Quran',
    'Draft event visible only to authorized organizer staff — must never appear in public student discovery.',
    now() + interval '5 days 10 hours',
    now() + interval '5 days 12 hours',
    null,
    'draft',
    null,
    null
  ),
  (
    '33333333-3333-4333-8333-333333333308',
    '11111111-1111-4111-8111-111111111101',
    '22222222-2222-4222-8222-222222222203',
    '[DEMO] Kuliah Isyak: Kelebihan Majlis Ilmu',
    'Ustaz Ahmad Firdaus',
    'Spirituality',
    'Past completed event excluded from default upcoming discovery.',
    now() - interval '2 days',
    now() - interval '2 days' + interval '1 hour 30 minutes',
    null,
    'completed',
    now() - interval '2 days 4 hours',
    null
  )
on conflict (id) do update set
  organization_id = excluded.organization_id,
  venue_id = excluded.venue_id,
  title = excluded.title,
  speaker = excluded.speaker,
  topic = excluded.topic,
  description = excluded.description,
  starts_at = excluded.starts_at,
  ends_at = excluded.ends_at,
  poster_url = excluded.poster_url,
  status = excluded.status,
  last_confirmed_at = excluded.last_confirmed_at,
  confirmed_by = excluded.confirmed_by;
