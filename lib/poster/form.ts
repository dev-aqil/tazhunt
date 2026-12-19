import type { EventInput, PosterSuggestion } from "../contracts";

export interface PosterForm {
  title: string;
  speaker: string;
  date: string;
  time: string;
  /** Venue name and address as one line of text. */
  venue: string;
  description: string;
}

/** The shared event input without its venue, which is passed on separately because it may not be saved yet. */
export type PosterEvent = Omit<EventInput, "venueId">;

export type PosterFormErrors = Partial<Record<keyof PosterForm, string>>;

export const EMPTY_POSTER_FORM: PosterForm = {
  title: "", speaker: "", date: "", time: "", venue: "", description: "",
};

export function formFromSuggestion(suggestion: PosterSuggestion, venue: string): PosterForm {
  return {
    title: suggestion.title ?? "",
    speaker: suggestion.speaker ?? "",
    date: suggestion.date ?? "",
    time: suggestion.time ?? "",
    venue,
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
  if (!form.venue.trim()) errors.venue = "Add the venue to continue.";
  if (form.date && form.time) {
    const startsAt = new Date(toMalaysiaTimestamp(form.date, form.time)).getTime();
    if (Number.isNaN(startsAt)) errors.date = "Check the date and time.";
    else if (startsAt <= now.getTime()) errors.date = "This date and time has passed. Check the date.";
  }
  return errors;
}

/** Call only after validatePosterForm returns no errors. The host stores the poster and sets posterUrl. */
export function toEventInput(form: PosterForm): PosterEvent {
  return {
    title: form.title.trim(),
    speaker: form.speaker.trim() || null,
    topic: null,
    description: form.description.trim() || null,
    startsAt: toMalaysiaTimestamp(form.date, form.time),
    endsAt: null,
    posterUrl: null,
  };
}
