import { useRef, useState, type FormEvent, type ReactNode } from "react";
import type { Venue } from "../../lib/contracts";
import { toEventInput, validatePosterForm, type PosterEvent, type PosterForm, type PosterFormErrors } from "../../lib/poster/form";
import { formatTime, MINUTES_AFTER_PRAYER, PRAYER_LABELS, PRAYER_ZONE_LABEL, type PrayerName } from "../../lib/poster/prayer";
import type { ChosenVenue } from "../../lib/poster/venue";
import { usePrayerStartTime } from "./usePrayerStartTime";
import { useVenue } from "./useVenue";
import { VenuePlaces } from "./VenuePlaces";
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
  /** Set when the poster says "after <prayer>" instead of a clock time. */
  afterPrayer: PrayerName | null;
  /** The prayer comes from a title such as "Kuliah Maghrib". */
  isPrayerInTitle: boolean;
  /** Set when the poster shows no year, so the next upcoming date was used. */
  isYearAssumed: boolean;
  posterPreview: string | null;
  posterSafetyNote: string | null;
  venues: Venue[];
  onBack: () => void;
  onSave: (event: PosterEvent, venue: ChosenVenue) => Promise<void>;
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

export function PosterReview({ mode, initialForm, afterPrayer, isPrayerInTitle, isYearAssumed, posterPreview, posterSafetyNote, venues, onBack, onSave }: PosterReviewProps) {
  const [typedForm, setForm] = useState(initialForm);
  const [hasTypedTime, setHasTypedTime] = useState(false);
  const [errors, setErrors] = useState<PosterFormErrors>({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const formElement = useRef<HTMLFormElement>(null);
  const prayer = hasTypedTime ? null : afterPrayer;
  const prayerStart = usePrayerStartTime(prayer, typedForm.date);
  const form = prayer ? { ...typedForm, time: prayerStart?.startTime ?? "" } : typedForm;
  const venue = useVenue(form.venue, venues);
  const hasSuggestions = mode === "ai" || mode === "demo";

  /** A time filled in from JAKIM, or a confirmed place, clears the error from an earlier save. */
  const errorFor = (name: keyof PosterForm) =>
    ((name === "time" && form.time) || (name === "venue" && venue.chosen) ? undefined : errors[name]);

  const prayerSource = prayer && (isPrayerInTitle ? `The title says ${PRAYER_LABELS[prayer]}` : `The poster says after ${PRAYER_LABELS[prayer]}`);

  function messageFor(name: keyof PosterForm): string | undefined {
    if (name === "time" && prayer && !form.time) {
      if (!form.date) return `${prayerSource}. Add the date and we'll work out the time.`;
      return prayerStart === null
        ? `${prayerSource}, but we couldn't get JAKIM's prayer times. Add the time here.`
        : `Getting the ${PRAYER_LABELS[prayer]} time from JAKIM…`;
    }
    if (errorFor(name)) return errorFor(name);
    if (!hasSuggestions || form[name] || initialForm[name]) return undefined;
    return name === "speaker" ? "Not clear on the poster. Add it if you know it." : "Not clear on the poster. Add it here.";
  }

  const prayerInfo = prayer && prayerStart
    ? `${prayerSource}. JAKIM's time is ${formatTime(prayerStart.prayerTime)} (${PRAYER_ZONE_LABEL}), plus ${MINUTES_AFTER_PRAYER} minutes. Change it if needed.`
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
    if (!problems.venue && !venue.chosen) problems.venue = "Find this place on the map and choose it to continue.";
    setErrors(problems);
    const firstProblem = (Object.keys(form) as (keyof PosterForm)[]).find((name) => problems[name]);
    if (firstProblem || !venue.chosen) {
      formElement.current?.querySelector<HTMLElement>(`[name="${firstProblem}"]`)?.focus();
      return;
    }
    setIsSaving(true);
    setSaveError(null);
    try {
      await onSave(toEventInput(form), venue.chosen);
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
          <div>
            <Field name="venue" label="Venue" required message={messageFor("venue")}>
              <input type="text" maxLength={500} autoComplete="off" {...bind("venue")} />
            </Field>
            <VenuePlaces venue={venue} />
          </div>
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
