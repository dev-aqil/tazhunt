# TazHunt — Project Context

> **Purpose:** Self-contained briefing for any developer or AI coding agent joining the project. It captures the full product discussion so no access to the original chat is required.
>
> **Project:** TazHunt (Tazkirah Hunter) — a student-first Islamic event discovery and travel-planning platform.
>
> **Repository state (updated 19 Dec 2026):** `https://github.com/dev-aqil/tazhunt.git`, branch `main`, contains `LICENSE` (PolyForm Strict 1.0.0), `AGENTS.md` (shared contributor/agent workflow) and this `context.md`. No application code exists yet. Work is tracked in GitHub issues #1–#11. See **§10 Hackathon sprint plan**.
>
> **Source discussion dates:** 18–19 December 2026. Competitor review in the discussion was based on publicly visible descriptions on 18 December 2026, not hands-on testing of every product.

## Status legend

| Marker | Meaning |
|---|---|
| **[Confirmed]** | Explicitly chosen or agreed by the project owner. Treat as a decision. |
| **[Direction]** | Agreed positioning / vision used throughout the discussion, but not yet implemented. |
| **[Suggested]** | Recommendation from the discussion. Useful, but **not** a final decision. |
| **[Open]** | Unresolved question that needs an owner decision. |
| **[Context]** | Background information, not a decision. |

---

## 1. Glossary and setting

| Term | Meaning in this project |
|---|---|
| **Tazkirah** | An Islamic lecture / reminder gathering, usually at a mosque, surau, university or public venue. Often tied to a prayer time such as Maghrib. |
| **Surau** | A smaller prayer hall, commonly on campuses or in residential areas. |
| **Ustaz / Ustazah** | Male / female Islamic teacher or preacher. |
| **Maghrib** | The sunset prayer; "Kuliah Maghrib" is a common lecture slot after it. |
| **Masjid** | Mosque. |
| **Hackathon MVP** | A demonstrable end-to-end product, not a full production launch. Seeded demo data is acceptable if clearly labelled. |

The product is being built for a **Muslim hackathon** in a Malaysian context. Nearby-campus mosques, surau and university Islamic societies are the initial event network.

---

## 2. Problem statement and target users

### 2.1 Original problem framing [Context]

The owner started with three problems:

1. **Lack of a centralized platform** — no official place where upcoming lectures are broadcast or published; announcements are scattered across WhatsApp groups, Instagram, Facebook, posters and university channels.
2. **Logistical hurdles** — attendees, especially students with limited transport, struggle to plan time and travel in advance.
3. **Loss of in-person blessings** — online lectures are convenient but miss the specific spiritual value of physically gathering (congregational prayer, community, seeking knowledge together). The owner's original wording cited: angels surrounding and praying for attendees, gatherings of knowledge being like gardens of Paradise, forgiveness of sins, and the reward of congregational prayer.

> **Handling rule [Suggested, adopted as framing caution]:** Encourage physical participation without implying online learning is worthless, and do not promise specific spiritual rewards per event unless accurately sourced.

### 2.2 Refined problem statement [Confirmed direction]

> University and college students often have limited time, transportation options and awareness of Islamic programmes happening around their campuses and surrounding communities. Although Islamic lectures and gatherings are organized by mosques, universities and independent organizations, information about these opportunities can be scattered across different communication channels. Students may struggle to identify suitable programmes, evaluate travel arrangements and confirm whether an event is still taking place. As a result, opportunities for physical participation in Islamic knowledge gatherings may be missed.

Three gaps to solve:

| Gap | Meaning |
|---|---|
| **Discovery gap** | Students don't know what programmes are happening around them. |
| **Transportation gap** | Students may not be able to reach programmes because of distance, time and transport limits. |
| **Information reliability gap** | Students may not know whether the event details are still accurate. |

### 2.3 Target users [Confirmed]

- **Primary:** University and college students.
- **Initial geography:** Mosques, surau, universities and public venues **surrounding selected university areas**. Owner chose "nearby" for the first event network — interpreted as one campus area plus its surrounding community, not nationwide coverage.
- **Illustrative persona [Context]:** "Amir", 21, lives near campus, uses public transport and occasionally rides with friends. Wants to attend a tazkirah after Maghrib but doesn't know which nearby mosque is hosting one. His questions: what's on tonight, which mosque is closest, how long will it take, can I get there without a car, is it still happening, how do I get there?
- **Secondary stakeholders:** Mosque committees, university Islamic societies, independent religious event organizers, Islamic institutions, and a small platform administrator role.

---

## 3. Product vision and positioning

### 3.1 Identity [Direction]

| Field | Value |
|---|---|
| Name | **TazHunt** — Tazkirah Hunter |
| Tagline | **Find Knowledge. Gather Together.** |
| Category | Islamic Event Discovery & Travel Planning |
| Pillars | **Discover** — find relevant tazkirah around campus and beyond; **Plan** — compare travel options and determine how to reach the venue; **Attend** — stay updated and participate |
| Core value proposition | "TazHunt makes attending Islamic knowledge gatherings easier by helping students discover nearby programmes, plan their journeys and stay informed about event updates." |

Alternative taglines were floated but not chosen: "Your Gateway to Islamic Gatherings", "Discover. Connect. Grow.", "Bringing Muslims Closer to Knowledge".

### 3.2 Product principle [Confirmed as the guiding rule]

> **TazHunt should not simply tell students which tazkirah is nearby. It should help them decide which tazkirah they can attend and how to get there.**

### 3.3 Competitive positioning [Confirmed direction]

Do **not** claim to be the first platform to centralize Islamic lectures. Several products already do much of that. Position TazHunt as **the more convenient, student-focused way to discover, plan and attend** — with travel practicality and fresh, trustworthy confirmation status as the wedge.

Challenge statement for the pitch: **the real opportunity is turning a student's intention to seek knowledge into actual attendance.**

### 3.4 Competitor context [Context — not decisions]

Reviewed platforms: **ilmu360°**, **Jelajah Masjid**, **Dzikir App**, **CariMasjid**, **Tanzeem**, **Masjid Kita**.

Reference links shared by the owner: Jelajah Masjid map, https://jelajahmasjid.com/en/map#@-0.7323,114.7688,4.78z, and ilmu360°, https://ilmu360.com/. These are for reference and inspiration only; no data reuse has been agreed.

Key takeaways from that review:

- ilmu360° and Jelajah Masjid already cover search by lecture/preacher/mosque/topic, filters, maps, directories, saves and reminders. Jelajah Masjid also has verification badges, navigation and event correction.
- Dzikir App already has nearby mosque/lecture discovery with radius selection (2/5/10/25 km), map/list views, directions and an attendance-intention reminder — very close to the original "scan nearby" concept.
- CariMasjid is mosque-first with committee verification and QR posters; Tanzeem connects attendees, organizers and speakers with QR check-in and event management; Masjid Kita focuses on mosque community management and digital passes.
- **Feature overlap table from the discussion:** search, date/preacher/mosque filters, nearby discovery, radius, maps, mosque directory, saves, reminders, navigation, publishing, organizer management and verification all exist individually across those platforms. Less clearly evidenced: confirmation shortly before an event, integrated multi-modal ETAs, and location-triggered commute notifications.
- Therefore: differentiate on **experience + travel/attendance planning + event freshness**, not on having more filters.

---

## 4. Product vision and proposed features

### 4.1 Original concept [Context]

| Area | Originally proposed |
|---|---|
| Core | Interactive calendar across mosques/universities/public spaces |
| Navigation | Directions by car, bike or public transport with estimated travel times |
| Confirmation | Organizer/staff confirms an event hours or a day ahead |
| Proximity alarms | Reminders for saved events; alerts for lectures within 1, 3, 5 or 10 km while commuting |
| Directory | Searchable mosque list with navigation |
| In plan | Live streaming; community section for feedback/suggestions/complaints/announcements |
| Long term | Collaboration with religious authorities (e.g. JAKIM, JAWI) |

### 4.2 Current scope [Confirmed decisions]

| Decision | Choice |
|---|---|
| Target audience | **Students** |
| Primary differentiator | **Travel** / attendance planning |
| Product ecosystem | **Both** — attendee mobile app + organizer web dashboard |
| MVP transport priority | **All modes** — walking, cycling, motorcycle, car, public transport |
| First event network | **Nearby** — campus-area mosques/surau and programmes around them |

### 4.3 System shape [Direction]

```
Student mobile app  ─┐
                     ├─ shared event database / API ─ organizer web dashboard
Platform admin UI  ─┘
```

- **Mobile app:** Home, Explore, Nearby, Event Details, Travel Options, My Events, Saved, Profile/Settings.
- **Organizer dashboard:** Dashboard, Manage Events, Create/Edit Event, Confirmation Centre, Venues, Organization Members, Settings.
- **Platform admin:** approve organizers, moderate events; later duplicate detection, user reports and audit log.

### 4.4 Requirements by priority

Priorities come from the discussion: **P0 = must-have for hackathon MVP**, **P1 = important after MVP**, **P2 = future**.

#### A. Student mobile app

| ID | Feature | P |
|---|---|---|
| M01 | Account: register, login, basic profile | P0 |
| M02 | Location: select university or current location | P0 |
| M03 | Permission: request location access with manual fallback | P0 |
| M04 | Search: programme, mosque, preacher or topic | P0 |
| M05 | Event listing: display upcoming events | P0 |
| M06 | Filters: date, venue, topic, distance | P0 |
| M07 | Nearby discovery: events within selected radius | P0 |
| M08 | Map view: mosques and programme locations | P0 |
| M09 | Event details: programme, speaker, venue, schedule | P0 |
| M10 | Event status: latest confirmation status | P0 |
| M11 | Travel planning: available travel options and estimated time | P0 |
| M12 | External navigation: open directions in a supported map app | P0 |
| M13 | Save events: add/remove saved programmes | P0 |
| M14 | My Events: saved upcoming programmes | P0 |
| M15 | Reminders | P1 |
| M16 | Push notifications for event changes | P1 |
| M17 | Calendar integration | P1 |
| M18 | Attendance feedback ("I attended") | P2 |
| M19 | Personalized discovery | P2 |

#### B. Travel and location (the main differentiator)

| ID | Feature | P |
|---|---|---|
| T01 | Location anchor: current location or selected university | P0 |
| T02 | Search radius: 1, 3, 5 and 10 km | P0 |
| T03 | Distance calculation between anchor and venue | P0 |
| T04 | Walking route and ETA where supported | P0 |
| T05 | Driving route and ETA where supported | P0 |
| T06 | Motorcycle route and ETA | P1 |
| T07 | Cycling route and ETA | P1 |
| T08 | Public transport routes and times where data exists | P1 |
| T09 | Route comparison by switching transport mode | P0 |
| T10 | Travel-time sorting | P1 |
| T11 | Arrival/departure planning | P1 |
| T12 | Route fallback to external navigation | P0 |

All five modes remain part of the product vision; motorcycle, cycling and transit are staged later because routing data availability must be confirmed. **Never display an ETA the routing provider cannot actually supply.**

#### C. Organizer web dashboard

| ID | Feature | P |
|---|---|---|
| O01 | Organizer login | P0 |
| O02 | Organization profile | P0 |
| O03 | Organization verification submission | P0 |
| O04 | Create event | P0 |
| O05 | Edit event | P0 |
| O06 | Venue selection / coordinates | P0 |
| O07 | Publish event | P0 |
| O08 | Confirm event still scheduled | P0 |
| O09 | Cancel event and notify saved users | P0 |
| O10 | Calendar view | P1 |
| O11 | Recurring programmes | P1 |
| O12 | Team permissions | P1 |
| O13 | Analytics (discovery/save stats) | P2 |

#### D. Platform administration

| Feature | P |
|---|---|
| Organizer approval | P0 |
| Event moderation | P0 |
| Duplicate detection | P1 |
| User reporting / corrections | P1 |
| Audit log of who changed event details | P1 |

#### E. Explicitly out of scope for the first MVP [Confirmed constraint]

Livestreaming, community reviews/social feeds, paid registration, ticketing/QR check-in, private speaker booking, complex mosque administration, advanced organizer analytics, continuous background location tracking, and making JAKIM/JAWI partnerships a launch requirement.

> **Update (19 Dec 2026):** Issue #11 adds a **stretch** prototype for attendance milestones and sponsored meal coupons. It needs an explicit *demo* attendance-verification mechanism, which partly overlaps "QR check-in" above. It stays a stretch goal only and must not delay the P0 flow (see §10).

---

## 5. User flows and expected behaviour

### 5.1 Student journey [Direction — the core flow to build]

**Stage 1 — Onboarding and location setup (essential)**

- Select a university or preferred campus area.
- Optionally allow current-location access.
- Choose preferred transport modes.
- Set default search radius.
- Two supported anchors: **Current location** and **My university**. The campus anchor matters when a student is at home but wants to plan the evening around campus.
- Location permission is optional; manual area/university selection must work.
- System loads the area and retrieves upcoming programmes.

**Stage 2 — Home and discovery (essential)**

Home prioritizes: search bar, **Explore**, **Find Nearby**, plus a small location-anchor selector. "Nearby Tazkirah" cards show: title/topic, venue, speaker, date/time, confirmation status, distance and estimated travel time.

**Stage 3 — Nearby discovery (core differentiator)**

- Tap **Find Nearby** → map + nearby listings.
- Radius choices: **1 / 3 / 5 / 10 km**.
- Trip.com-style list with **List / Map** toggle.
- Sort options: **shortest travel time, nearest venue, earliest upcoming event, most recently confirmed event**. Distance is not the only sort.

**Stage 4 — Event evaluation (essential)**

Detail page fields: programme, topic, preacher, date, time (start + estimated end if provided), venue, address, distance, status, organizer, last update, optional poster/photo.

Critical rule: **organizer verification** (is the account legitimately tied to the organization?) and **event confirmation** (has this particular event been recently reconfirmed?) are separate fields and must not be conflated.

**Stage 5 — Travel planning (main differentiator)**

- "Get Directions" first presents transport choices rather than jumping straight to a single map link.
- Modes: walking, bicycle, motorcycle, car, public transport. Each supported route shows **estimated time · route distance · estimated arrival · navigation action**.
- Use a routing service that supports the relevant modes; fall back to external navigation where needed.
- Future idea **[Suggested]:** "Travel-friendly events" — rank by journey time rather than straight-line distance, since a 4 km event with good transport can be easier than a 2 km one without.

**Stage 6 — Save and schedule (essential)**

- Save adds the event to My Events.
- User can set a reminder, get notified on status changes, optionally add to calendar, and be warned about overlapping saved events.
- **Saving is an intention, not a booking or guaranteed seat.**

**Stage 7 — Updates and attendance**

- Organizer confirms before the event; saved users receive an update, e.g. "Your saved tazkirah is confirmed! Kuliah Maghrib — Masjid Al-Ikhlas, Today 7:30 PM, Confirmed by organizer."
- After the event, user may optionally tap "I attended" — no location proof required.

### 5.2 Organizer journey [Direction]

1. Register organization and submit details for verification.
2. Create programme: title, topic, preacher, date, time, description.
3. Set location: pick an existing mosque or add a venue with address and map pin.
4. Publish → discoverable by nearby students.
5. Confirm programme status shortly before the gathering.
6. Manage changes: update schedule/venue or cancel; saved users are notified.

Only authorized accounts may mark an event officially confirmed. Recurring programmes (e.g. every Wednesday Kuliah Maghrib) should be created once **[P1]** with per-occurrence edits.

### 5.3 Event data and status lifecycle [Direction]

Recommended event fields:

| Category | Fields |
|---|---|
| Basic | Event ID, title, topic, description, category |
| Speaker | Name, biography, optional photo |
| Schedule | Start date, start time, end time (if known) |
| Venue | Mosque name, address, latitude, longitude |
| Organizer | Organization ID, name |
| Verification | Organization verification status |
| Status | Draft, Published, Pending, Confirmed, Changed, Cancelled, Completed |
| Confirmation | Last confirmation timestamp + confirming account |
| Media | Poster, optional photos |
| Recurrence | Recurrence rule where applicable |

Lifecycle: **Draft → Published / Awaiting confirmation → Confirmed → Changed → Cancelled → Completed/Past**.

Rules:

- **Published does not automatically mean confirmed.** An event posted two weeks ago with no reconfirmation must not show the same trust indicator as one verified recently.
- Suggested **[Suggested]:** request final confirmation within 24 hours before the event; make the window configurable.
- **Cancellation overrides every other status.**
- Recurring events are stored as individual occurrences so cancelling one Wednesday does not cancel the whole series.
- Always show when the status was last confirmed, not just a green badge.

### 5.4 Business rules and edge cases [Direction]

| Scenario | Expected behaviour |
|---|---|
| User denies location access | Manual location selection still works |
| No events within radius | Suggest expanding the radius |
| Event has no latest confirmation | Show "awaiting confirmation" |
| Event cancelled | Mark clearly and notify saved users |
| Event details change | Reflect in app and notify affected users |
| Routing data unavailable | Offer external directions |
| Public transport unavailable | Say transit estimates aren't available; don't invent an ETA |
| Multiple events at one venue | List separately by schedule |
| One occurrence of recurring event cancelled | Cancel only that occurrence |
| Two saved events overlap | Warn in My Events |
| Venue coordinates wrong | Authorized organizer/admin can correct |
| User saves an event | Never imply registration or a reserved seat |

### 5.5 MVP acceptance criteria [Direction]

| Function | Criterion |
|---|---|
| Location selection | Student can choose university or current location |
| Nearby discovery | Events within chosen radius appear with distance and available travel info |
| Event search | Search by programme, mosque or preacher |
| Event details | All required fields shown |
| Travel planning | User can pick an available transport mode and see the route estimate |
| Save event | Saved event appears in My Events |
| Organizer publishing | Authorized organizer can publish an event |
| Event confirmation | Authorized organizer can update the confirmation timestamp |
| Cancellation | Cancelled event clearly marked; saved users notified |
| Modification | Organizer changes reflected in the mobile app |

Example test case: *Given a student has selected a university as anchor, when they choose a 5 km radius, then eligible upcoming events within that radius appear with distance and available travel information.*

### 5.6 Hackathon demonstration [Direction]

> **Sprint guidance from the team lead (19 Dec 2026, 1:08 am) [Confirmed]:** "The focus is not a full working app, but a complete flow from start to finish, front end, just one flow." Prioritise one polished, clickable end-to-end journey over breadth. The issue board (#8) still describes an organizer → student loop on shared data. **[Open]** Should the single flow be student-only on mock data, or the minimal organizer publish/confirm → student discover/save loop below?

1. **Organizer:** logs into dashboard, publishes Kuliah Maghrib, selects a mosque location, confirms the event.
2. **Student:** opens app, selects campus as discovery location.
3. **Discovery:** searches within 5 km and finds the newly published tazkirah.
4. **Travel:** opens event, checks speaker/topic, compares routes, picks a transport mode.
5. **Confirmation:** saves the event; organizer updates status; student receives the update.
6. **Attendance:** follows directions, later optionally reports attendance.

Use realistic but clearly labelled demo data; real mosque partnerships are not required to prove the workflow.

---

## 6. Technical decisions and implementation ideas

### 6.1 Architecture [Direction]

- Mobile attendee app, responsive organizer web dashboard, small platform admin surface.
- Shared event database/API so a dashboard change is reflected in the app.
- Authentication and role/permission separation: attendee, organizer staff, admin. Organizer verification is an admin-controlled state.
- Build foundation first: event data model → organizer dashboard → mobile Home/Explore → Nearby/map → travel integration → saved events/notifications → end-to-end test.

### 6.2 Location and routing [Direction]

- Two anchors: current location and chosen university; manual fallback always available.
- The travel map exposes 1/5/15 km radius presets; straight-line radius filtering is applied locally for all supported venue data. The existing events API retains its original 1/3/5/10 km query options until a shared contract update is coordinated.
- Do not build a navigation engine. Use a routing/map provider; open directions in an established map app when in-app routing isn't available.
- Show ETA only when the provider returns one. Prefer a provider supporting the relevant modes; verify Malaysian coverage, especially for public transport and motorcycle.
- Suggested **[Suggested]:** emphasize public transport in ordering while still supporting all modes (owner chose "all" for MVP).

### 6.3 Trust model [Direction]

- Separate `organization_verified` from `event_confirmation`.
- Store `last_confirmed_at` and `confirmed_by`.
- Cancellation overrides all other statuses.
- Moderation: organizer approval, event reporting/correction, duplicate detection and audit log as the system grows.

### 6.4 Privacy, security and non-functional requirements [Direction]

| Area | Requirement |
|---|---|
| Privacy | No continuous background location tracking by default; location only on demand; never expose a user's live location to others |
| Security | Organizer permissions and authenticated accounts |
| Reliability | Event details reflect latest stored update |
| Performance | Home and listings load quickly on normal networks |
| Usability | Simple navigation, readable cards |
| Accessibility | Readable contrast, screen-reader support |
| Compatibility | Common Android and iOS devices |
| Data efficiency | Avoid loading large maps/images unnecessarily |
| Scalability | Add more mosques, campuses and regions later |

### 6.5 Success metrics [Direction]

Prefer measuring the actual problem over downloads:

- Events discovered, events saved, directions launched, self-reported attendance, confirmed events, organizer activity.
- **Favourite metric: discovery-to-attendance conversion rate** — of users who save an event, how many later indicate they attended.

### 6.6 Design system [Direction]

- Feel like **Trip.com meets GSC/TGV**, with a subtle Islamic identity — not a conventional "Islamic app" look.
- Clean white/warm-neutral backgrounds; rounded event cards; real mosque/event photography; clear typography; simple icons.
- Palette: Deep Teal `#0F766E` (branding/headings), Turquoise `#2CBFB3` (interactive), Emerald `#059669` (buttons/confirmation), Mint `#E6F7F3` (background accents), Soft White `#F8FAFA` (main background), Dark Slate `#193B3A` (text).
- Name the location action **Find Nearby**, not "Scan Nearby" (avoids QR-scanning confusion).
- Show walking/travel time next to kilometres — critical for students without a car.
- Note: the owner attached a sample main-page image in the discussion; the image content is **not** captured here and must be reviewed separately if available.

### 6.7 Suggested first screens [Suggested]

Start with four screens only: **Home, Nearby discovery, Event details, Travel planning**. Full inventory later: 10 mobile screens (welcome/onboarding, location/university selection, home, explore/search, nearby map/listings, event details, travel options, My Events, saved items, profile/settings) and 6 organizer screens (login, dashboard, event management, create/edit event, confirmation management, organization profile).

### 6.8 Suggested documents still to create [Suggested]

PRD, UI/UX screen specification, technical architecture. This `context.md` is the seed for the PRD.

---

## 7. Data sources and external integrations

| Source / integration | Status | Notes |
|---|---|---|
| Organizer-submitted events | **Core plan** | Mosque committees, university societies, independent organizers; requires verification and permissions |
| Seeded demo events | **Confirmed for hackathon** | 1 campus area, ~3–5 mosques/surau, ~8 events with mixed statuses; clearly labelled as demo data |
| Community event submission with moderation | **[Suggested]** | Community (non-organizer) poster submission not adopted yet |
| AI poster extraction (organizer side) | **P0 issue #6** | Organizer uploads a poster → AI suggests title/speaker/date-time/venue → organizer reviews and publishes; uncertain fields stay editable and are never fabricated; manual entry is the fallback. **[Open]** AI provider and access to be confirmed during the sprint |
| Maps / routing provider | **Needed** | Walking + driving for P0; transit/cycling/motorcycle later; verify Malaysian coverage; no invented ETAs |
| External navigation app | **P0 fallback** | Open directions when in-app routing is unavailable |
| Push notifications | **P1** | Status changes, reminders; avoid notification spam |
| Calendar integration | **P1** | Optional add-to-calendar for saved events |
| Livestreaming | **Deferred** | Needs extra infrastructure |
| Religious authorities (JAKIM/JAWI etc.) | **Long-term only** | Opportunity, not a launch dependency. Owner's notes name JAKIM, JAWI and the Minister of Religious Affairs, positioning TazHunt as a modern alternative to banners and mosque loudspeakers |
| Competitor sites (ilmu360°, Jelajah Masjid, Dzikir App, CariMasjid, Tanzeem, Masjid Kita) | **Reference only** | Used for positioning research; no scraping or data reuse decided |

No decision has been made to scrape competitor event data. The primary source of truth should be verified organizers, with admin moderation.

---

## 8. Agreed priorities, constraints and unresolved questions

### 8.1 Confirmed decisions (safe to implement against)

1. Name and meaning: **TazHunt / Tazkirah Hunter**.
2. Audience: **students**; first network **nearby campus-area mosques/surau**.
3. Differentiator: **travel and attendance planning**, not more event filters.
4. Ecosystem: **mobile app + organizer web dashboard** (plus minimal admin).
5. MVP transport: **all modes** in the vision, staged with walking/driving first in P0.
6. Pillars and journey: **Discover → Plan → Attend**.
7. Core principle: help students decide **which tazkirah they can attend and how to get there**.
8. Positioning: **more convenient way to discover/plan/attend**, not "first central platform".
9. Hackathon scope: P0 only, seeded demo data, end-to-end demo required (publish → discover → travel → confirm → attend).
10. Privacy: on-demand location only; no background tracking; saving ≠ booking.
11. Trust: separate organizer verification from event confirmation; show last-confirmed time; cancellation overrides.
12. Design: turquoise→green palette, TGV/Trip.com-inspired UX, "Find Nearby" naming.
13. Hackathon format: **5-hour sprint**; deliverable is **one complete front-end flow from start to finish**, not a full working app (§10).
14. Work is distributed through GitHub issues #1–#11, following the GitHub Flow in `AGENTS.md` (one branch per issue, then a PR to `main` with teammate review).

### 8.2 Constraints

- Hackathon timeframe — demo a complete loop, not a full ecosystem.
- No real religious-authority partnership required for the demo.
- Routing/transit data may be incomplete — design graceful fallback.
- Event supply is the operational risk: an app with no events won't retain users.
- Avoid notification spam and intrusive location tracking.
- Religious claims must be accurate and contextualized.

### 8.3 Unresolved questions [Open]

1. Which specific university/campus area is the pilot?
2. Which routing/map provider will be used, and what modes/ETAs does it actually support in Malaysia?
3. Should public transport be emphasized in UI ordering even though "all modes" was chosen?
4. What is the final confirmation window — 24 hours suggested, configurable?
5. Merge **My Events** and **Saved**, or keep both? The discussion noted they overlap.
6. Hosting and notification infrastructure; managed Supabase PostgreSQL, Auth and Storage are confirmed for the backend (see §12).
7. Database implementation and migration details (#7); the shared event/API contract is defined in §12 and lib/contracts.ts.
8. How to validate the problem with real students and organizers before/after the hackathon.
9. Long-term business/sustainability model (suggested: free for students and mosques initially; partnerships later).
10. Whether to adopt the **[Suggested]** extras: Tazkirah Journal, route-aware nearby notifications ("while commuting" alerts within 1/3/5/10 km from the original concept), "travel-friendly events" sorting, attendance analytics, community feedback. (Organizer-side poster/AI extraction is now tracked as P0 issue #6.)
11. Final approval of tagline and visual sample (sample image not available in the source discussion).
12. Exact shape of the single front-end demo flow for the 5-hour sprint (see §5.6 and §10).
13. Confirmed stack: **mobile-first Next.js app + responsive organizer dashboard + managed Supabase backend** (see §12).
14. Attendance-reward verification mechanism and sponsor model for stretch issue #11 (demo only).
15. Issue owners: none of issues #1–#11 had assignees at the time of writing.

---

## 9. Quick orientation for a new agent

If you are continuing this project:

- **Do not** start by adding filters, livestream, community feed or ticketing.
- **Do** implement the smallest credible loop: event model → organizer publish/confirm → app nearby discovery → details with status → route options/external directions → save → status update.
- Preserve the status rules and privacy constraints in §5.3–5.4 and §6.4; they are the product's trust foundation.
- Treat everything marked **[Suggested]** or **[Open]** as needing owner confirmation before implementation.
- For the hackathon day plan, issue map, timings and team tooling, see **§10**.

---

## 10. Hackathon sprint plan (19 December 2026)

### 10.1 Format and deadlines [Confirmed]

| Item | Detail |
|---|---|
| Sprint length | **5 hours** |
| Deliverable focus | **One working end-to-end flow, start to finish**, connecting the organizer and student through shared data. Labelled demo data is fine. |
| Feature freeze target | **~2:00 pm MYT** (issue #8) |
| Submission deadline | **Before 3:30 pm MYT, 19 Dec 2026** (issue #10) |
| Submission contents | Public GitHub repo (owner authorizes making it public and confirms no secrets), project description, tools used, **2–3 minute YouTube demo video**; live demo URL optional |
| Organizer instructions | https://theconfidentmuslim.app/events/hackathon-2026 |
| Finalist round | 4-minute presentation + 2-minute Q&A (issue #9) |

### 10.2 Issue map [Confirmed: issues exist on GitHub, all unassigned at time of writing]

| # | Title | Priority | Key scope / acceptance | Depends on |
|---|---|---|---|---|
| 1 | Project foundation and shared contracts | **P0 · First** | Agree stack, repo structure, local dev commands, env var names, event schema/statuses/API contract; team can run project locally. Confirmed: **mobile-first Next.js app + responsive organizer dashboard + managed Supabase backend** | — |
| 2 | Shared design system and UI components | P0 | Turquoise/emerald tokens, typography, controls, event cards, confirmation states, accessible touch targets for both surfaces | #1 |
| 3 | Student event discovery and details | P0 | Home, Find Nearby, map/list, event details; campus/current-location anchor with manual fallback; radius filters; status + last update; location-denied/empty states; save → My Events | #1, #2, #7 |
| 4 | Travel planning and navigation | P0 | Walking + driving routes/ETAs when supported; cycling/motorcycle/transit only if coverage and time allow; clear fallback; no invented ETAs; open in map app | #1, #3, #7 |
| 5 | Mosque organizer dashboard and event management | P0 | Simple responsive UI (older/less technical staff, large controls): create/edit, venue, publish, reconfirm (timestamp), cancel (takes precedence); AI prefill when ready | #1, #2, #7 |
| 6 | AI poster extraction and review | P0 | Poster → editable suggested fields; never fabricate missing values; explicit human review before publishing; manual fallback if AI is unavailable | #1, #5, #7 |
| 7 | Backend, database and demo event data | P0 | One shared data source/API for both surfaces; minimal organizer permissions; saved events; seed **3–5 venues, ~8 events with mixed states** near one campus; secrets out of Git; invalid-input handling | #1 |
| 8 | End-to-end integration and testing | P0 · Shared | Test demo journey: organizer poster/manual → publish → confirm; student find → save → navigate; changed/cancelled status visible. Verify fallbacks and cancellation precedence | #1–#7 |
| 9 | Create demo video and finalist pitch | P0 · Shared | 2–3 min video with real product footage (AI-assisted production optional); pitch covers target users, travel planning, event freshness; prep answers on competitors, event supply, feasibility | #8 |
| 10 | Final hackathon submission | P0 · Shared | See §10.1 | #8, #9 |
| 11 | Student attendance rewards and sponsored meal coupons | **Stretch** | Milestones (e.g. 10 tazkirah attended), sample sponsored meal coupon/local-shop discount funded as infaq/sedekah (optionally anonymous); explicit demo verification (saving ≠ attendance); no real sponsors/transactions claimed | #3, #7, #8 |

Suggested execution order **[Suggested]:** #1 first (everyone briefly), then #2/#7 in parallel, then #3/#4/#5 in parallel, then #6, then #8 → #9 → #10. #11 only if the core flow is finished.

### 10.3 Team tooling and setup [Confirmed as shared by the team]

- **Node.js** LTS from https://nodejs.org/en/download (check with `where.exe node` and `where.exe npm`).
- On Windows PowerShell, allow npm global scripts: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.
- **OpenCode CLI** (AI coding agent used by the team): `npm install -g @opencode/cli`. Other agents in use or allowed per `AGENTS.md`: Codex, Antigravity, Kiro.
- **Git** + **GitHub CLI (`gh`)** for cloning, branching, PRs and pushes; authenticate with `gh auth login` and `gh auth setup-git`. The repo is private until the owner makes it public for submission.
- Follow `AGENTS.md`: `git fetch origin`, branch per issue (e.g. `feat/3-event-discovery`), PR to `main` with `Closes #<n>`, teammate review, never force-push shared branches, never commit secrets.

## 11. Official submission portal and judging rubric (19 December 2026)

Source: https://build.theconfidentmuslim.app/submit — verified in the signed-in submission form on 19 December 2026. Team: 6ix7even. Submit before 3:30 pm MYT; entries may be updated until the deadline.

### Required entry fields

| Field | Requirement |
|---|---|
| Project name | TazHunt |
| Track | Choose the team's agreed competition track |
| One-line summary | At least 10 characters |
| Description | At least 50 characters; explain the product, target users and how it works |
| GitHub repository | Public at submission |
| Tools used | List actual tools and services used |
| Demo video | YouTube, 2-3 minutes, Public or Unlisted |

Optional: live demo URL, Git commit hash, downloadable project copy and its SHA-256 fingerprint. Record the working product, identify who it helps, demonstrate the main task and name the tools used. Check that the video is viewable by judges. The first-round judging focuses on the description, tools and video.

### Published judging weights

| Criterion | Weight |
|---|---:|
| Working build | 30% |
| Technical quality | 20% |
| Problem and track fit | 20% |
| Originality | 15% |
| Submission clarity | 15% |

The working build and technical quality together account for 50%. Prioritize a genuinely usable, integrated prototype: organizer publishes or confirms an event, student finds it, checks its status, compares available travel options and opens directions. Test actual interactions and shared data, including dashboard changes appearing in the student interface. Seeded data and demo limitations must be clear. Preserve enough time to fix integration bugs, record the demo and submit. Stretch rewards must not delay the core flow.

Finalists present for 4 minutes followed by 2 minutes of Q&A. See the official schedule at https://theconfidentmuslim.app/events/hackathon-2026.

## 12. Shared implementation contract (issue #1)

### 12.1 Architecture

The existing Next.js App Router, React and TypeScript project is the frontend foundation. Build student and organizer views in the same repository and use one shared HTTP API. The student interface is mobile-first and may be installed as a PWA once PWA setup is implemented. The organizer interface is responsive for desktop and mobile. A separate presentation route can be added during the final sprint.

Managed Supabase PostgreSQL, Auth and Storage are the confirmed backend. Blakie (idrisharis12) owns Supabase project creation, migrations, permissions and the shared event APIs in issue #7. The HTTP contract below is independent of the backend implementation. Issue #4 uses OpenStreetMap map tiles with visible attribution and Valhalla for walking, motorcycle and car route estimates. For local testing, the public Valhalla endpoint is best-effort; configure VALHALLA_BASE_URL for another compatible service. The local travel screen is /travel and uses curated Sunway and Seksyen 3 Bangi venue locations. Select the poster vision provider with the owner of #6.

- `app/(student)/`: future shared student layout and routes `/`, `/nearby`, `/events/[id]`, `/events/[id]/travel`, `/saved` and `/profile`. Coordinate moving the existing mobile shell into the group before adding routes under it.
- `app/organizer/`: organizer dashboard and event editing screens, owned by #5.
- `app/api/`: shared server API. #7 owns event, venue, authentication and saved-event persistence; #4 owns travel; #6 owns poster extraction.
- `lib/contracts.ts`: canonical TypeScript payloads for all frontend/API contributors.
- `public/icons/`, `app/globals.css`: existing mobile design foundation, owned by #2/#13 within their assigned scopes.

Run `npm ci`, then `npm run dev` from the repository root and open http://localhost:3000. Use `npm run build` before opening a PR. Copy `.env.example` to `.env.local` only when using a real integration. Fill the relevant values after the issue owners provide access privately. Never commit actual credentials. Browser map keys must be restricted to authorized origins/APIs; private integration keys remain server-side.

### 12.2 Shared event data

Import the shapes from `lib/contracts.ts`. IDs are opaque strings, date/time values use ISO 8601 timestamps with an explicit timezone, and the UI presents them in Malaysia time. Coordinates use decimal latitude/longitude. Missing optional content uses null. The read model embeds a venue and an organization to avoid extra frontend requests.

Supabase PostgreSQL storage contract (issue #7):

| Entity | Minimum fields |
|---|---|
| organizations | id, name, verified |
| organization_members | organization_id, user_id, role |
| venues | id, name, address, latitude, longitude, photo_url |
| events | id, organization_id, venue_id, title, speaker, topic, description, starts_at, ends_at, poster_url, status, last_confirmed_at, confirmed_by, updated_at |
| saved_events | user_id, event_id, saved_at; unique pair of user_id and event_id |

Keep the organization verification flag separate from the status of individual events. Public API responses omit internal account identifiers; backend records who confirmed an event.

| Status | Display / behavior |
|---|---|
| draft | Private to authorized organizer staff; not listed for students. |
| published | Listed for discovery; show Awaiting confirmation. |
| confirmed | Show Confirmed with lastConfirmedAt. |
| changed | Show Updated / awaiting reconfirmation following a schedule or venue change. |
| cancelled | Show Cancelled; override previous confirmation. |
| completed | Past event; exclude from upcoming discovery. |

Valid lifecycle: draft -> published -> confirmed; published/confirmed -> changed when significant details change; published/confirmed/changed -> confirmed by authorized organizer; published/confirmed/changed -> cancelled; published/confirmed/changed -> completed when past. Cancelling takes precedence, so cancelled events cannot be confirmed via the normal action API. Reconfirmation updates lastConfirmedAt and the internal confirming user. Changed and cancelled events may retain the historical confirmation timestamp, but their current status controls the UI. Only published/confirmed/changed future events appear by default in upcoming discovery. Existing saved events still show cancellation or changes.

### 12.3 HTTP contract

Every JSON response uses `ApiResponse<T>`: success returns data and null error; failure returns null data and a machine-readable error code/message. Server checks authentication, organization membership, input and status transitions. Use HTTP 400 for invalid input, 401 for unauthenticated, 403 for forbidden, 404 for missing resources, 409 for invalid state changes, and 500 for unexpected failures.

| Method | Path | Request / response | Owner |
|---|---|---|---|
| GET | /api/events | Optional lat, lng, radiusKm (1/3/5/10), q, date (YYYY-MM-DD in Malaysia time); returns EventListItem[] | #7 |
| GET | /api/events/:id | Returns TazkirahEvent; excludes drafts from public access | #7 |
| GET | /api/venues | Returns Venue[] for venue selection | #7 |
| GET | /api/organizer/events | Returns authenticated organizer's TazkirahEvent[] including drafts | #7 |
| POST | /api/organizer/events | EventInput; creates draft and returns TazkirahEvent | #7 |
| PATCH | /api/organizer/events/:id | Partial<EventInput>; updates fields and returns TazkirahEvent | #7 |
| POST | /api/organizer/events/:id/actions | { action: EventAction }; returns updated TazkirahEvent | #7 |
| GET | /api/saved-events | Returns authenticated user's TazkirahEvent[] | #7 |
| PUT | /api/saved-events/:id | Idempotently save an event; returns { saved: true } | #7 |
| DELETE | /api/saved-events/:id | Idempotently remove an event; returns { saved: false } | #7 |
| POST | /api/travel | TravelRequest; returns TravelOption[] | #4 |
| POST | /api/poster/extract | Multipart image field `poster`; returns PosterSuggestion for human review | #6 |

Event listing supplies straight-line distanceKm when an origin is provided, otherwise null. Filtering by radius requires both coordinates. Route durationSeconds and distanceMeters come from actual routing results. Unavailable transport modes return available false with null duration and distance; external navigation fallback may still have a directionsUrl. Poster extraction suggestions are editable and unsupported/uncertain fields remain null. The organizer resolves a suggested venue name to an existing venue ID before saving. A poster suggestion never publishes an event automatically.

### 12.4 Integration workflow

- #3 and #5 can build UI against the shared types using local fixtures until #7 endpoints are ready. Use the exact shared payload shapes; keep any temporary fixtures within the assigned feature branch.
- #7 implements data storage and event API authorization; never trust user-supplied organization IDs or verification state. Derive the identity from the authenticated session. Seed venues/events with mixed statuses near the agreed pilot.
- #4 and #6 each implement the documented portions of the API and coordinate their integration points with the frontend owners.
- #8 validates a change from the organizer interface appearing in student discovery and saved-event views, plus routing and poster fallback behavior. Re-fetch on screen focus or after a known mutation; live push is not required for this sprint.
- Changes to this shared contract require coordination among the issue owners before merging. Keep one stable event shape instead of divergent copies in frontend branches.
