import type { PosterSuggestion } from "../contracts";

export const MAX_SHORT_TEXT = 200;
const MAX_DESCRIPTION = 2000;

export function cleanText(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;
  return value.trim().slice(0, maxLength) || null;
}

/** Keeps only a real calendar date written as YYYY-MM-DD. */
export function cleanDate(value: unknown): string | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString().slice(0, 10) === value ? value : null;
}

/** Keeps only a 24-hour HH:MM time. */
function cleanTime(value: unknown): string | null {
  return typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value) ? value : null;
}

/** Turns untrusted AI output into the shared shape. Anything unusable becomes null, never a guess. */
export function toPosterSuggestion(raw: unknown): PosterSuggestion {
  const fields = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    title: cleanText(fields.title, MAX_SHORT_TEXT),
    speaker: cleanText(fields.speaker, MAX_SHORT_TEXT),
    date: cleanDate(fields.date),
    time: cleanTime(fields.time),
    venueName: cleanText(fields.venueName, MAX_SHORT_TEXT),
    description: cleanText(fields.description, MAX_DESCRIPTION),
  };
}

/** Values the AI copied from the poster. Nothing here is trusted yet. */
export interface PrintedDate {
  dateText?: unknown;
  day?: unknown;
  month?: unknown;
  year?: unknown;
}

export interface ResolvedDate {
  date: string | null;
  /** True when the poster shows no year, so the next upcoming date was used. */
  isYearAssumed: boolean;
}

const UNCLEAR: ResolvedDate = { date: null, isYearAssumed: false };

/** Sunday first, matching Date.getUTCDay(). */
const WEEKDAYS = [
  /\b(?:ahad|minggu|sunday|sun)\b/i,
  /\b(?:isnin|senin|monday|mon)\b/i,
  /\b(?:selasa|tuesday|tues?)\b/i,
  /\b(?:rabu|wednesday|wed)\b/i,
  /\b(?:khamis|kamis|thursday|thurs?)\b/i,
  /\b(?:jumaat|jumat|friday|fri)\b/i,
  /\b(?:sabtu|saturday|sat)\b/i,
];

const toIsoDate = (year: number, month: number, day: number) =>
  cleanDate(`${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`);

/**
 * Turns the printed date into YYYY-MM-DD. A missing year becomes the next upcoming date, and a date that
 * does not fall on the printed weekday is left blank, because one of the two was misread or misprinted.
 * `today` is the current date in Malaysia as YYYY-MM-DD.
 */
export function resolvePrintedDate({ dateText, day, month, year }: PrintedDate, today: string): ResolvedDate {
  if (typeof dateText !== "string" || !Number.isInteger(day) || !Number.isInteger(month)) return UNCLEAR;

  // Only accept a year that is really printed, not one the AI supplied itself.
  const hasPrintedYear = Number.isInteger(year) && dateText.includes(String(year));
  const thisYear = Number(today.slice(0, 4));
  const date = hasPrintedYear
    ? toIsoDate(year as number, month as number, day as number)
    : [thisYear, thisYear + 1].map((option) => toIsoDate(option, month as number, day as number))
      .find((option) => option && option >= today) ?? null;
  if (!date) return UNCLEAR;

  const printedWeekdays = WEEKDAYS.flatMap((pattern, index) => (pattern.test(dateText) ? [index] : []));
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
  if (printedWeekdays.length > 0 && !printedWeekdays.includes(weekday)) return UNCLEAR;
  return { date, isYearAssumed: !hasPrintedYear };
}
