import type { EventInput, PosterSuggestion, Venue } from "../contracts";

export interface PosterForm {
  title: string;
  speaker: string;
  date: string;
  time: string;
  venueId: string;
  description: string;
}

export type PosterFormErrors = Partial<Record<keyof PosterForm, string>>;

export const EMPTY_POSTER_FORM: PosterForm = {
  title: "", speaker: "", date: "", time: "", venueId: "", description: "",
};

const normalizeName = (name: string) => name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** Matches only an identical name that belongs to one venue. Anything else is the organizer's choice. */
export function matchVenueId(venueName: string | null, venues: Venue[]): string {
  if (!venueName) return "";
  const matches = venues.filter((venue) => normalizeName(venue.name) === normalizeName(venueName));
  return matches.length === 1 ? matches[0].id : "";
}

export function formFromSuggestion(suggestion: PosterSuggestion, venues: Venue[]): PosterForm {
  return {
    title: suggestion.title ?? "",
    speaker: suggestion.speaker ?? "",
    date: suggestion.date ?? "",
    time: suggestion.time ?? "",
    venueId: matchVenueId(suggestion.venueName, venues),
    description: suggestion.description ?? "",
  };
}

/** Malaysia has one timezone, UTC+8, with no daylight saving. */
const toMalaysiaTimestamp = (date: string, time: string) => `${date}T${time}:00+08:00`;

export function validatePosterForm(form: PosterForm, now: Date): PosterFormErrors {
  const errors: PosterFormErrors = {};
  if (!form.title.trim()) errors.title = "Add the title to continue.";
  if (!form.date) errors.date = "Add the date to continue.";
  if (!form.time) errors.time = "Add the start time to continue.";
  if (!form.venueId) errors.venueId = "Choose the venue to continue.";
  if (form.date && form.time) {
    const startsAt = new Date(toMalaysiaTimestamp(form.date, form.time)).getTime();
    if (Number.isNaN(startsAt)) errors.date = "Check the date and time.";
    else if (startsAt <= now.getTime()) errors.date = "This date and time has passed. Check the date.";
  }
  return errors;
}

/** Call only after validatePosterForm returns no errors. The host stores the poster and sets posterUrl. */
export function toEventInput(form: PosterForm): EventInput {
  return {
    title: form.title.trim(),
    speaker: form.speaker.trim() || null,
    topic: null,
    description: form.description.trim() || null,
    startsAt: toMalaysiaTimestamp(form.date, form.time),
    endsAt: null,
    venueId: form.venueId,
    posterUrl: null,
  };
}
