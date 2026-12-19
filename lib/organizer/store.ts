/**
 * Organizer data access for issue #5.
 *
 * Uses the shared HTTP contract (context.md §12.3) when NEXT_PUBLIC_USE_API=true.
 * With Supabase configured it uses the real API by default. Without configuration
 * (or when explicitly disabled), it uses clearly labelled browser-local demo data.
 */
import type {
  ApiResponse,
  EventAction,
  EventInput,
  Organization,
  TazkirahEvent,
  Venue,
} from "../contracts";

import type { PosterReading } from "../poster/provider";
import { getBrowserSupabase, hasSupabaseConfig } from "../supabase/browser";

export const USE_API = process.env.NEXT_PUBLIC_USE_API === "true" ||
  (process.env.NEXT_PUBLIC_USE_API !== "false" && hasSupabaseConfig);

export class StoreError extends Error {
  constructor(public code: string, message: string) {
    super(message);
  }
}

// ---------- Real API (#7) ----------

async function authenticatedHeaders(init?: HeadersInit): Promise<Headers> {
  const { data, error } = await getBrowserSupabase().auth.getSession();
  if (error || !data.session) {
    throw new StoreError("UNAUTHORIZED", "Please sign in again.");
  }
  const headers = new Headers(init);
  headers.set("Authorization", `Bearer ${data.session.access_token}`);
  return headers;
}

export async function listOrganizerOrganizations(): Promise<Organization[]> {
  const supabase = getBrowserSupabase();
  const { data, error } = await supabase
    .from("organization_members")
    .select("organization:organizations!inner(id,name,verified)")
    .order("organization_id");

  if (error) throw new StoreError("DATABASE_ERROR", error.message);
  return (data ?? []).flatMap((row) => {
    const organizations = row.organization as unknown as Organization | Organization[] | null;
    return organizations ? (Array.isArray(organizations) ? organizations : [organizations]) : [];
  });
}

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = path.startsWith("/api/organizer/")
    ? await authenticatedHeaders(init?.headers)
    : new Headers(init?.headers);
  if (init?.body && !(init.body instanceof FormData)) headers.set("Content-Type", "application/json");
  const res = await fetch(path, { ...init, headers });
  let body: ApiResponse<T>;
  try {
    body = await res.json();
  } catch {
    throw new StoreError("bad_response", `The server returned an unexpected response (${res.status}).`);
  }
  if (body.error) throw new StoreError(body.error.code, body.error.message);
  return body.data as T;
}

// ---------- Local demo store ----------

const KEY = "tazhunt.organizer.demo.v1";
const MY_TZ = "+08:00";

export const DEMO_ORG: Organization = { id: "org-demo-assalam", name: "Masjid As-Salam (demo)", verified: true };

const DEMO_VENUES: Venue[] = [
  { id: "venue-assalam", name: "Masjid As-Salam (demo)", address: "Jalan Demo 1, Kuala Lumpur", latitude: 3.1201, longitude: 101.6544, photoUrl: null },
  { id: "venue-surau-kampus", name: "Surau Kampus Utama (demo)", address: "Kampus Utama, Kuala Lumpur", latitude: 3.1225, longitude: 101.6566, photoUrl: null },
  { id: "venue-dewan", name: "Dewan Serbaguna Taman Ilmu (demo)", address: "Taman Ilmu, Kuala Lumpur", latitude: 3.1172, longitude: 101.6601, photoUrl: null },
];

interface DemoState {
  events: TazkirahEvent[];
}

/** YYYY-MM-DD in Malaysia time, `days` from today. */
function myDate(days: number): string {
  const d = new Date(Date.now() + days * 86400000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kuala_Lumpur" }).format(d);
}

export function toIso(date: string, time: string): string {
  return `${date}T${time}:00${MY_TZ}`;
}

function seed(): DemoState {
  const now = new Date().toISOString();
  const ago = (h: number) => new Date(Date.now() - h * 3600000).toISOString();
  const base = (id: string, venue: Venue, over: Partial<TazkirahEvent>): TazkirahEvent => ({
    id,
    title: "",
    speaker: null,
    topic: null,
    description: null,
    startsAt: now,
    endsAt: null,
    venue,
    organization: DEMO_ORG,
    posterUrl: null,
    status: "published",
    lastConfirmedAt: null,
    updatedAt: now,
    ...over,
  });
  const [masjid, surau, dewan] = DEMO_VENUES;
  return {
    events: [
      base("evt-demo-1", masjid, {
        title: "Kuliah Maghrib: Adab Penuntut Ilmu",
        speaker: "Ustaz Mirza bin Ahmad",
        topic: "Adab",
        startsAt: toIso(myDate(0), "19:30"),
        endsAt: toIso(myDate(0), "20:30"),
        status: "published",
      }),
      base("evt-demo-2", masjid, {
        title: "Tazkirah Remaja",
        speaker: "Ustazah Nur Aisyah",
        topic: "Youth",
        startsAt: toIso(myDate(1), "20:00"),
        endsAt: toIso(myDate(1), "21:00"),
        status: "confirmed",
        lastConfirmedAt: ago(2),
      }),
      base("evt-demo-3", surau, {
        title: "Kelas Tafsir Juz Amma",
        speaker: "Ustaz Hakim Zainal",
        topic: "Tafsir",
        startsAt: toIso(myDate(2), "21:00"),
        endsAt: toIso(myDate(2), "22:00"),
        status: "changed",
        lastConfirmedAt: ago(30),
      }),
      base("evt-demo-4", dewan, {
        title: "Forum Belia & Media Sosial",
        speaker: "Panel jemputan",
        startsAt: toIso(myDate(4), "20:30"),
        status: "draft",
      }),
      base("evt-demo-5", masjid, {
        title: "Kuliah Subuh: Sirah Nabawiyah",
        speaker: "Ustaz Mirza bin Ahmad",
        startsAt: toIso(myDate(3), "06:15"),
        status: "cancelled",
        lastConfirmedAt: ago(48),
      }),
    ],
  };
}

function load(): DemoState {
  if (typeof window === "undefined") return { events: [] };
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as DemoState;
  } catch {
    /* corrupted demo data: reseed below */
  }
  const s = seed();
  save(s);
  return s;
}

function save(s: DemoState) {
  window.localStorage.setItem(KEY, JSON.stringify(s));
}

export function resetDemoData() {
  if (USE_API) return;
  save(seed());
}

function find(s: DemoState, id: string): TazkirahEvent {
  const e = s.events.find((x) => x.id === id);
  if (!e) throw new StoreError("not_found", "This event no longer exists.");
  return e;
}

function validate(input: Partial<EventInput>, partial: boolean) {
  if (!partial || input.title !== undefined) {
    if (!input.title?.trim()) throw new StoreError("invalid_input", "Please enter a title.");
  }
  if (!partial || input.startsAt !== undefined) {
    if (!input.startsAt || Number.isNaN(Date.parse(input.startsAt))) throw new StoreError("invalid_input", "Please choose a valid date and start time.");
  }
  if (input.endsAt && input.startsAt && Date.parse(input.endsAt) <= Date.parse(input.startsAt)) {
    throw new StoreError("invalid_input", "End time must be after the start time.");
  }
  if (!partial || input.venueId !== undefined) {
    if (!DEMO_VENUES.some((v) => v.id === input.venueId)) throw new StoreError("invalid_input", "Please choose a venue.");
  }
}

// ---------- Public functions (same shapes as the HTTP contract) ----------

export async function listVenues(): Promise<Venue[]> {
  if (USE_API) return api<Venue[]>("/api/venues");
  return DEMO_VENUES;
}

export async function listOrganizerEvents(): Promise<TazkirahEvent[]> {
  if (USE_API) return api<TazkirahEvent[]>("/api/organizer/events");
  return load().events;
}

export async function getOrganizerEvent(id: string): Promise<TazkirahEvent> {
  if (USE_API) {
    const all = await listOrganizerEvents();
    const e = all.find((x) => x.id === id);
    if (!e) throw new StoreError("not_found", "This event no longer exists.");
    return e;
  }
  return find(load(), id);
}

export async function createEvent(input: EventInput): Promise<TazkirahEvent> {
  if (USE_API) return api<TazkirahEvent>("/api/organizer/events", { method: "POST", body: JSON.stringify(input) });
  validate(input, false);
  const s = load();
  const now = new Date().toISOString();
  const e: TazkirahEvent = {
    id: `evt-${Date.now().toString(36)}`,
    title: input.title.trim(),
    speaker: input.speaker,
    topic: input.topic,
    description: input.description,
    startsAt: input.startsAt,
    endsAt: input.endsAt,
    venue: DEMO_VENUES.find((v) => v.id === input.venueId)!,
    organization: DEMO_ORG,
    posterUrl: input.posterUrl,
    status: "draft",
    lastConfirmedAt: null,
    updatedAt: now,
  };
  s.events.push(e);
  save(s);
  return e;
}

export async function updateEvent(id: string, input: Partial<EventInput>): Promise<TazkirahEvent> {
  if (USE_API) return api<TazkirahEvent>(`/api/organizer/events/${id}`, { method: "PATCH", body: JSON.stringify(input) });
  const s = load();
  const e = find(s, id);
  validate({ startsAt: e.startsAt, endsAt: e.endsAt, ...input }, true);
  if (e.status === "cancelled" || e.status === "completed") {
    throw new StoreError("invalid_state", "Cancelled or past events can't be edited.");
  }
  const significant =
    (input.title !== undefined && input.title.trim() !== e.title) ||
    (input.speaker !== undefined && input.speaker !== e.speaker) ||
    (input.startsAt !== undefined && input.startsAt !== e.startsAt) ||
    (input.endsAt !== undefined && input.endsAt !== e.endsAt) ||
    (input.venueId !== undefined && input.venueId !== e.venue.id);
  if (input.title !== undefined) e.title = input.title.trim();
  if (input.speaker !== undefined) e.speaker = input.speaker;
  if (input.topic !== undefined) e.topic = input.topic;
  if (input.description !== undefined) e.description = input.description;
  if (input.startsAt !== undefined) e.startsAt = input.startsAt;
  if (input.endsAt !== undefined) e.endsAt = input.endsAt;
  if (input.posterUrl !== undefined) e.posterUrl = input.posterUrl;
  if (input.venueId !== undefined) e.venue = DEMO_VENUES.find((v) => v.id === input.venueId)!;
  // Contract: schedule/venue change on a listed event needs reconfirmation.
  if (significant && (e.status === "published" || e.status === "confirmed")) e.status = "changed";
  e.updatedAt = new Date().toISOString();
  save(s);
  return e;
}

export async function runAction(id: string, action: EventAction): Promise<TazkirahEvent> {
  if (USE_API) return api<TazkirahEvent>(`/api/organizer/events/${id}/actions`, { method: "POST", body: JSON.stringify({ action }) });
  const s = load();
  const e = find(s, id);
  const now = new Date().toISOString();
  const listed = e.status === "published" || e.status === "confirmed" || e.status === "changed";
  if (action === "publish") {
    if (e.status !== "draft") throw new StoreError("invalid_state", "Only drafts can be published.");
    e.status = "published";
  } else if (action === "confirm") {
    // Cancellation takes precedence: cancelled events can't be confirmed.
    if (!listed) throw new StoreError("invalid_state", e.status === "cancelled" ? "This event is cancelled and can't be confirmed." : "Publish the event before confirming it.");
    e.status = "confirmed";
    e.lastConfirmedAt = now;
  } else if (action === "cancel") {
    if (!listed) throw new StoreError("invalid_state", "Only published events can be cancelled.");
    e.status = "cancelled";
  }
  e.updatedAt = now;
  save(s);
  return e;
}

/** Poster extraction (#6). Throws when the service is unavailable so the UI falls back to manual entry. */
export async function extractPoster(file: File): Promise<{ suggestion: PosterReading; demo: boolean }> {
  const form = new FormData();
  form.append("poster", file);
  let res: Response;
  try {
    const headers = USE_API ? await authenticatedHeaders() : undefined;
    res = await fetch("/api/poster/extract", { method: "POST", body: form, headers, signal: AbortSignal.timeout(30_000) });
  } catch {
    throw new StoreError("unavailable", "Auto-fill is unavailable right now.");
  }
  if (!res.ok) throw new StoreError("unavailable", "Auto-fill is unavailable right now.");
  const body = (await res.json()) as ApiResponse<PosterReading>;
  if (body.error) throw new StoreError(body.error.code, body.error.message);
  return { suggestion: body.data, demo: res.headers.get("X-Poster-Source") === "demo" };
}
