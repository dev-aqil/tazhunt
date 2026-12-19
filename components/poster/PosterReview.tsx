import { useRef, useState, type FormEvent, type ReactNode } from "react";
import type { EventInput, Venue } from "../../lib/contracts";
import { toEventInput, validatePosterForm, type PosterForm, type PosterFormErrors } from "../../lib/poster/form";
import { formatTime, MINUTES_AFTER_PRAYER, PRAYER_LABELS, PRAYER_ZONE_LABEL, type PrayerName } from "../../lib/poster/prayer";
import { describeLocation, matchVenue, type PosterLocation } from "../../lib/poster/venue";
import { usePrayerStartTime } from "./usePrayerStartTime";
import styles from "./poster.module.css";

export type ReviewMode = "ai" | "demo" | "unavailable" | "manual";

const NOTES: Record<ReviewMode, string> = {
  ai: "We filled in what we could read. Check every detail against your poster.",
  demo: "Demo mode: these are sample details, not read from your poster. Replace them with your own.",
  unavailable: "We couldn't read your poster right now. Type the details below.",
  manual: "Enter your event details.",
};

interface PosterReviewProps {
  mode: ReviewMode;
  initialForm: PosterForm;
  posterLocation: PosterLocation;
  /** Set when the poster says "after <prayer>" instead of a clock time. */
  afterPrayer: PrayerName | null;
  /** Set when the poster shows no year, so the next upcoming date was used. */
  isYearAssumed: boolean;
  posterPreview: string | null;
  posterSafetyNote: string | null;
  venues: Venue[];
  onBack: () => void;
  onSave: (event: EventInput) => Promise<void>;
}

interface FieldProps {
  name: keyof PosterForm;
  label: string;
  required?: boolean;
  message?: string;
  info?: string;
  children: ReactNode;
}

function Field({ name, label, required = false, message, info, children }: FieldProps) {
  return (
    <div className={styles.field} data-flagged={Boolean(message)}>
      <label htmlFor={`poster-${name}`}>{label}{required && " (required)"}</label>
      {children}
      <p id={`poster-${name}-message`} className={styles.hint}>{message ?? info}</p>
    </div>
  );
}

export function PosterReview({ mode, initialForm, posterLocation, afterPrayer, isYearAssumed, posterPreview, posterSafetyNote, venues, onBack, onSave }: PosterReviewProps) {
  const [typedForm, setForm] = useState(initialForm);
  const [hasTypedTime, setHasTypedTime] = useState(false);
  const [errors, setErrors] = useState<PosterFormErrors>({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const formElement = useRef<HTMLFormElement>(null);
  const prayer = hasTypedTime ? null : afterPrayer;
  const prayerStart = usePrayerStartTime(prayer, typedForm.date);
  const form = prayer ? { ...typedForm, time: prayerStart?.startTime ?? "" } : typedForm;
  const hasSuggestions = mode === "ai" || mode === "demo";

  /** A time filled in from JAKIM after a failed save clears its "missing" error. */
  const errorFor = (name: keyof PosterForm) => (name === "time" && form.time ? undefined : errors[name]);

  const printedLocation = describeLocation(posterLocation);
  const chosenVenue = venues.find((venue) => venue.id === form.venueId);

  /** Compares the venue field with the location on the poster. */
  function venueWarning(): string | undefined {
    if (chosenVenue) {
      return matchVenue(posterLocation, [chosenVenue]).venueId
        ? undefined
        : "This venue doesn't clearly match the location on the poster. Check it before saving.";
    }
    const { similarVenue } = matchVenue(posterLocation, venues);
    return similarVenue
      ? `${similarVenue.name} has a similar name, but its saved address is ${similarVenue.address}. Choose it only if it's the same place.`
      : "We couldn't match this to one saved venue. Choose it if it's in the list. If not, it needs to be added to your venues first.";
  }

  function messageFor(name: keyof PosterForm): string | undefined {
    if (name === "time" && prayer && !form.time) {
      if (!form.date) return `The poster says after ${PRAYER_LABELS[prayer]}. Add the date and we'll work out the time.`;
      return prayerStart === null
        ? `The poster says after ${PRAYER_LABELS[prayer]}, but we couldn't get JAKIM's prayer times. Add the time here.`
        : `Getting the ${PRAYER_LABELS[prayer]} time from JAKIM…`;
    }
    if (name === "venueId" && printedLocation) return venueWarning();
    if (errorFor(name)) return errorFor(name);
    if (!hasSuggestions || form[name] || initialForm[name]) return undefined;
    return name === "speaker" ? "Not clear on the poster. Add it if you know it." : "Not clear on the poster. Add it here.";
  }

  const prayerInfo = prayer && prayerStart
    ? `The poster says after ${PRAYER_LABELS[prayer]}. JAKIM's time is ${formatTime(prayerStart.prayerTime)} (${PRAYER_ZONE_LABEL}), plus ${MINUTES_AFTER_PRAYER} minutes. Change it if needed.`
    : undefined;

  const yearInfo = isYearAssumed && form.date === initialForm.date
    ? "The poster doesn't show a year, so we used the next upcoming date. Check it."
    : undefined;

  const summaryInfo = mode === "ai" && form.description && form.description === initialForm.description
    ? "A short summary written by AI from the poster. Check it's right."
    : undefined;

  const bind = (name: keyof PosterForm) => ({
    id: `poster-${name}`,
    name,
    value: form[name],
    "aria-invalid": Boolean(errorFor(name)),
    "aria-describedby": `poster-${name}-message`,
    onChange: (event: { target: { value: string } }) => {
      const { value } = event.target;
      if (name === "time") setHasTypedTime(true);
      setForm((current) => ({ ...current, [name]: value }));
      setErrors((current) => ({ ...current, [name]: undefined }));
    },
  });

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (isSaving) return;
    const problems = validatePosterForm(form, new Date());
    setErrors(problems);
    const firstProblem = (Object.keys(form) as (keyof PosterForm)[]).find((name) => problems[name]);
    if (firstProblem) {
      formElement.current?.querySelector<HTMLElement>(`[name="${firstProblem}"]`)?.focus();
      return;
    }
    setIsSaving(true);
    setSaveError(null);
    try {
      await onSave(toEventInput(form));
    } catch {
      setSaveError("We couldn't save your event. Your details are still here, so try again.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form ref={formElement} onSubmit={handleSubmit} noValidate>
      <p className={styles.note} data-mode={mode} role="status">{NOTES[mode]}</p>
      <div className={styles.columns}>
        {posterPreview && (
          <figure className={styles.poster}>
            <img className={styles.preview} src={posterPreview} alt="Your uploaded poster" />
            <figcaption>{posterSafetyNote}</figcaption>
          </figure>
        )}
        <div className={styles.fields}>
          <Field name="title" label="Title" required message={messageFor("title")}>
            <input type="text" maxLength={200} {...bind("title")} />
          </Field>
          <Field name="speaker" label="Speaker" message={messageFor("speaker")}>
            <input type="text" maxLength={200} {...bind("speaker")} />
          </Field>
          <Field name="date" label="Date" required message={messageFor("date")} info={yearInfo}>
            <input type="date" {...bind("date")} />
          </Field>
          <Field name="time" label="Start time" required message={messageFor("time")} info={prayerInfo}>
            <input type="time" {...bind("time")} />
          </Field>
          <Field name="venueId" label="Venue" required message={messageFor("venueId")} info={chosenVenue && `Saved address: ${chosenVenue.address}`}>
            {printedLocation && <p className={styles.printed}><b>On the poster:</b> {printedLocation}</p>}
            <select {...bind("venueId")}>
              <option value="">Choose a venue</option>
              {venues.map((venue) => <option key={venue.id} value={venue.id}>{venue.name}</option>)}
            </select>
          </Field>
          <Field name="description" label="Description" info={summaryInfo}>
            <textarea rows={3} maxLength={2000} {...bind("description")} />
          </Field>
        </div>
      </div>
      <p className={styles.error} role="alert">{saveError}</p>
      <div className={styles.actions}>
        <button type="submit" className={styles.primary} data-busy={isSaving}>{isSaving ? "Saving…" : "Save as draft"}</button>
        <button type="button" className={styles.secondary} onClick={onBack} disabled={isSaving}>
          {mode === "manual" ? "Use a poster" : "Change poster"}
        </button>
      </div>
      <p className={styles.draftNote}>Students can't see a draft until you publish it.</p>
    </form>
  );
}
