import type { EventAction, EventInput, EventStatus, SearchRadiusKm } from "./contracts";

const VALID_RADII = new Set<number>([1, 3, 5, 10]);
const VALID_ACTIONS = new Set<string>(["publish", "confirm", "cancel"]);
const SIGNIFICANT_FIELDS: ReadonlyArray<keyof EventInput> = ["startsAt", "endsAt", "venueId", "title"];
const ISO_WITH_TZ_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,6})?)?(Z|[+-]\d{2}:\d{2})$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_RE.test(value);
}

export function isValidIsoTimestamp(value: string): boolean {
  return ISO_WITH_TZ_RE.test(value) && !Number.isNaN(Date.parse(value));
}

export function isValidDateYmd(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const parsed = Date.parse(`${value}T00:00:00+08:00`);
  return !Number.isNaN(parsed);
}

/** Return YYYY-MM-DD formatted in Asia/Kuala_Lumpur (UTC+8). */
export function toMalaysiaDate(isoString: string): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kuala_Lumpur",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(new Date(isoString));
}

/** Great-circle straight-line distance in km (rounded to 2 decimals). */
export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

export interface EventsQuery {
  lat: number | null;
  lng: number | null;
  radiusKm: SearchRadiusKm | null;
  q: string | null;
  date: string | null;
}

export function parseEventsQuery(params: URLSearchParams): { ok: true; value: EventsQuery } | { ok: false; message: string } {
  const latRaw = params.get("lat");
  const lngRaw = params.get("lng");
  const radiusRaw = params.get("radiusKm");
  const qRaw = params.get("q");
  const dateRaw = params.get("date");

  const hasLat = latRaw !== null && latRaw.trim() !== "";
  const hasLng = lngRaw !== null && lngRaw.trim() !== "";
  if (hasLat !== hasLng) {
    return { ok: false, message: "Both lat and lng must be provided together." };
  }

  let lat: number | null = null;
  let lng: number | null = null;
  if (hasLat && hasLng) {
    lat = Number(latRaw);
    lng = Number(lngRaw);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      return { ok: false, message: "lat must be a number between -90 and 90." };
    }
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
      return { ok: false, message: "lng must be a number between -180 and 180." };
    }
  }

  let radiusKm: SearchRadiusKm | null = null;
  if (radiusRaw !== null && radiusRaw.trim() !== "") {
    const parsedRadius = Number(radiusRaw);
    if (!VALID_RADII.has(parsedRadius)) {
      return { ok: false, message: "radiusKm must be one of 1, 3, 5, or 10." };
    }
    if (lat === null || lng === null) {
      return { ok: false, message: "Filtering by radiusKm requires both lat and lng." };
    }
    radiusKm = parsedRadius as SearchRadiusKm;
  }

  let date: string | null = null;
  if (dateRaw !== null && dateRaw.trim() !== "") {
    if (!isValidDateYmd(dateRaw.trim())) {
      return { ok: false, message: "date must use YYYY-MM-DD format." };
    }
    date = dateRaw.trim();
  }

  const q = qRaw && qRaw.trim() !== "" ? qRaw.trim() : null;
  return { ok: true, value: { lat, lng, radiusKm, q, date } };
}

function readNullableString(value: unknown, field: string): { ok: true; value: string | null } | { ok: false; message: string } {
  if (value === null || value === undefined) return { ok: true, value: null };
  if (typeof value !== "string") return { ok: false, message: `${field} must be a string or null.` };
  const trimmed = value.trim();
  return { ok: true, value: trimmed === "" ? null : trimmed };
}

export function validateEventInput(body: unknown): { ok: true; value: EventInput } | { ok: false; message: string } {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, message: "Request body must be a JSON object." };
  }
  const obj = body as Record<string, unknown>;

  if (typeof obj.title !== "string" || obj.title.trim() === "") {
    return { ok: false, message: "title is required." };
  }
  if (typeof obj.venueId !== "string" || !isUuid(obj.venueId)) {
    return { ok: false, message: "venueId must be a valid UUID." };
  }
  if (typeof obj.startsAt !== "string" || !isValidIsoTimestamp(obj.startsAt)) {
    return { ok: false, message: "startsAt must be an ISO 8601 timestamp with timezone." };
  }

  const speaker = readNullableString(obj.speaker, "speaker");
  if (speaker.ok === false) return { ok: false, message: speaker.message };
  const topic = readNullableString(obj.topic, "topic");
  if (topic.ok === false) return { ok: false, message: topic.message };
  const description = readNullableString(obj.description, "description");
  if (description.ok === false) return { ok: false, message: description.message };
  const posterUrl = readNullableString(obj.posterUrl, "posterUrl");
  if (posterUrl.ok === false) return { ok: false, message: posterUrl.message };

  let endsAt: string | null = null;
  if (obj.endsAt !== null && obj.endsAt !== undefined) {
    if (typeof obj.endsAt !== "string" || !isValidIsoTimestamp(obj.endsAt)) {
      return { ok: false, message: "endsAt must be an ISO 8601 timestamp with timezone or null." };
    }
    if (Date.parse(obj.endsAt) <= Date.parse(obj.startsAt)) {
      return { ok: false, message: "endsAt must be after startsAt." };
    }
    endsAt = obj.endsAt;
  }

  return {
    ok: true,
    value: {
      title: obj.title.trim(),
      speaker: speaker.value,
      topic: topic.value,
      description: description.value,
      startsAt: obj.startsAt,
      endsAt,
      venueId: obj.venueId,
      posterUrl: posterUrl.value,
    },
  };
}

export function validateEventPatch(body: unknown): { ok: true; value: Partial<EventInput> } | { ok: false; message: string } {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, message: "Request body must be a JSON object." };
  }
  const obj = body as Record<string, unknown>;
  const patch: Partial<EventInput> = {};

  if ("title" in obj) {
    if (typeof obj.title !== "string" || obj.title.trim() === "") {
      return { ok: false, message: "title must be a non-empty string." };
    }
    patch.title = obj.title.trim();
  }
  if ("venueId" in obj) {
    if (typeof obj.venueId !== "string" || !isUuid(obj.venueId)) {
      return { ok: false, message: "venueId must be a valid UUID." };
    }
    patch.venueId = obj.venueId;
  }
  if ("startsAt" in obj) {
    if (typeof obj.startsAt !== "string" || !isValidIsoTimestamp(obj.startsAt)) {
      return { ok: false, message: "startsAt must be an ISO 8601 timestamp with timezone." };
    }
    patch.startsAt = obj.startsAt;
  }
  if ("endsAt" in obj) {
    if (obj.endsAt === null) {
      patch.endsAt = null;
    } else if (typeof obj.endsAt === "string" && isValidIsoTimestamp(obj.endsAt)) {
      patch.endsAt = obj.endsAt;
    } else {
      return { ok: false, message: "endsAt must be an ISO 8601 timestamp with timezone or null." };
    }
  }
  for (const field of ["speaker", "topic", "description", "posterUrl"] as const) {
    if (field in obj) {
      const parsed = readNullableString(obj[field], field);
      if (parsed.ok === false) return { ok: false, message: parsed.message };
      patch[field] = parsed.value;
    }
  }

  if (Object.keys(patch).length === 0) {
    return { ok: false, message: "At least one updatable field is required." };
  }
  return { ok: true, value: patch };
}

export function validateEventAction(body: unknown): { ok: true; value: EventAction } | { ok: false; message: string } {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, message: "Request body must be a JSON object." };
  }
  const action = (body as Record<string, unknown>).action;
  if (typeof action !== "string" || !VALID_ACTIONS.has(action)) {
    return { ok: false, message: "action must be one of: publish, confirm, cancel." };
  }
  return { ok: true, value: action as EventAction };
}

export function hasSignificantChange(patch: Partial<EventInput>): boolean {
  return SIGNIFICANT_FIELDS.some((field) => field in patch);
}

/**
 * Enforces context.md §12.2 status transitions:
 * - draft -> published (via publish)
 * - published | confirmed | changed -> confirmed (via confirm)
 * - published | confirmed | changed -> cancelled (via cancel)
 * - cancelled overrides all states; cannot be confirmed or re-published.
 * - completed events cannot be mutated through normal actions.
 */
export function resolveNextStatus(
  current: EventStatus,
  action: EventAction
): { ok: true; next: EventStatus } | { ok: false; message: string } {
  if (current === "cancelled") {
    return { ok: false, message: "Cancelled events cannot be transitioned via organizer actions." };
  }
  if (current === "completed") {
    return { ok: false, message: "Completed events cannot be modified via organizer actions." };
  }
  if (action === "publish") {
    if (current !== "draft") {
      return { ok: false, message: `Only draft events can be published (current: ${current}).` };
    }
    return { ok: true, next: "published" };
  }
  if (action === "confirm") {
    if (current === "draft") {
      return { ok: false, message: "Draft events must be published before confirming." };
    }
    return { ok: true, next: "confirmed" };
  }
  // action === "cancel"
  if (current === "draft") {
    return { ok: false, message: "Draft events cannot be cancelled; update or delete them instead." };
  }
  return { ok: true, next: "cancelled" };
}
