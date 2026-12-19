import type { PosterSuggestion } from "../contracts";

const MAX_SHORT_TEXT = 200;
const MAX_DESCRIPTION = 2000;

function cleanText(value: unknown, maxLength: number): string | null {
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
