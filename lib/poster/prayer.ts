/** Names follow the fields in JAKIM's e-Solat response. */
export type PrayerName = "fajr" | "dhuhr" | "asr" | "maghrib" | "isha";

export interface PrayerStartTime {
  prayer: PrayerName;
  /** Prayer time from JAKIM, HH:MM in Malaysia time. */
  prayerTime: string;
  /** Event start: the prayer time plus MINUTES_AFTER_PRAYER. */
  startTime: string;
}

/** Team rule: "after <prayer>" on a poster means this many minutes after the prayer time. */
export const MINUTES_AFTER_PRAYER = 30;

/** JAKIM zone for the pilot area: Gombak, Petaling, Sepang, Hulu Langat, Hulu Selangor, Shah Alam. */
export const PRAYER_ZONE = "SGR01";
export const PRAYER_ZONE_LABEL = "Petaling zone";

export const PRAYER_LABELS: Record<PrayerName, string> = {
  fajr: "Subuh", dhuhr: "Zohor", asr: "Asar", maghrib: "Maghrib", isha: "Isyak",
};

const PRAYER_SPELLINGS: Record<PrayerName, string> = {
  fajr: "subuh|subh|fajr",
  dhuhr: "zohor|zuhur|zuhr|dhuhr|dzuhur|zohr",
  asr: "asar|asr|ashar",
  maghrib: "maghrib|magrib",
  isha: "isyak|isya|isha|ishak",
};

const AFTER_WORDS = "(?:selepas|lepas|seusai|usai|ba'?da|after)";
const PRAYER_WORDS = "(?:(?:solat|sembahyang|prayer|the)\\s+)*";

export function isPrayerName(value: unknown): value is PrayerName {
  return typeof value === "string" && Object.hasOwn(PRAYER_LABELS, value);
}

/**
 * Finds "after <prayer>" in the time printed on a poster, in Malay or English. A prayer name alone,
 * "before <prayer>", or a poster that states its own minutes returns null for the organizer to fill in.
 */
export function prayerFromTimeText(timeText: unknown): PrayerName | null {
  if (typeof timeText !== "string") return null;
  const text = timeText.toLowerCase().replace(/[’‘`]/g, "'").replace(/\s+/g, " ");
  if (/\d+\s*(?:minit|minutes?|mins?)\b/.test(text)) return null;
  for (const prayer of Object.keys(PRAYER_SPELLINGS) as PrayerName[]) {
    if (new RegExp(`\\b${AFTER_WORDS}\\s+${PRAYER_WORDS}(?:${PRAYER_SPELLINGS[prayer]})\\b`).test(text)) return prayer;
  }
  return null;
}

const EVENT_WORDS = "(?:kuliah|kuliyyah|ceramah|tazkirah|pengajian|kelas|program|majlis|talk|lecture)";
const EVENT_KINDS = "(?:(?:khas|perdana|mingguan|bulanan|umum)\\s+)?";

/** Finds the prayer an event is named after, such as "Kuliah Maghrib". A talk about a prayer returns null. */
export function prayerFromTitle(title: string | null): PrayerName | null {
  const text = (title ?? "").toLowerCase().replace(/\s+/g, " ");
  for (const prayer of Object.keys(PRAYER_SPELLINGS) as PrayerName[]) {
    const name = `(?:${PRAYER_SPELLINGS[prayer]})`;
    if (new RegExp(`\\b${EVENT_WORDS}\\s+${EVENT_KINDS}${name}\\b|\\b${name}\\s+${EVENT_WORDS}\\b`).test(text)) return prayer;
  }
  return prayerFromTimeText(title);
}

/** Adds the team rule to an HH:MM time. Returns null if it would pass midnight. */
export function startTimeAfterPrayer(prayerTime: string): string | null {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(prayerTime)) return null;
  const [hours, minutes] = prayerTime.split(":").map(Number);
  const total = hours * 60 + minutes + MINUTES_AFTER_PRAYER;
  if (!(total < 24 * 60)) return null;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

/** Reads one prayer time from a JAKIM response for a single date, or null if it is not as expected. */
export function parseJakimPrayerTime(body: unknown, date: string, prayer: PrayerName): string | null {
  const days = (body as { prayerTime?: unknown } | null)?.prayerTime;
  if (!Array.isArray(days) || days.length !== 1) return null;
  const day = days[0] as Record<string, unknown>;
  // JAKIM uses Malay month abbreviations (and some responses use English).
  const months = ["jan", "feb", "mac|mar", "apr", "mei|may", "jun", "jul", "ogo|aug", "sep", "okt|oct", "nov", "dis|dec"];
  const [year, month, dayOfMonth] = date.split("-");
  const [jakimDay, jakimMonth, jakimYear] = String(day?.date).split("-");
  if (jakimDay !== dayOfMonth || jakimYear !== year ||
      !months[Number(month) - 1]?.split("|").includes(jakimMonth?.toLowerCase())) return null;
  return /^((?:[01]\d|2[0-3]):[0-5]\d):\d{2}$/.exec(String(day[prayer]))?.[1] ?? null;
}

/** "19:25" becomes "7:25 pm". */
export function formatTime(time: string): string {
  const [hours, minutes] = time.split(":");
  const hour = Number(hours);
  return `${hour % 12 || 12}:${minutes} ${hour < 12 ? "am" : "pm"}`;
}
