"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import type { EventInput, TazkirahEvent, Venue } from "../../lib/contracts";
import { StoreError, USE_API, createEvent, extractPoster, getOrganizerEvent, listVenues, runAction, toIso, updateEvent } from "../../lib/organizer/store";
import { errorText, useLang, type Dict } from "./i18n";
import { isValidDateYmd } from "../../lib/validation";
import type { PosterReading } from "../../lib/poster/provider";
import { protectPoster } from "../../lib/poster/protect";
import { describeLocation, matchVenue } from "../../lib/poster/venue";
import { PRAYER_LABELS, PRAYER_ZONE_LABEL, type PrayerName } from "../../lib/poster/prayer";
import { usePrayerStartTime } from "../../components/poster/usePrayerStartTime";
import { Icon, StatusBadge, longDate, toInputs } from "./ui";

interface Fields {
  title: string;
  speaker: string;
  topic: string;
  date: string;
  start: string;
  end: string;
  venueId: string;
  description: string;
}

type ErrKey = "errTitle" | "errDate" | "errStart" | "errEnd" | "errVenue";
type Errors = Partial<Record<keyof Fields, ErrKey>>;
type Step = "poster" | "details";
type Hint = (t: Dict) => string;
type Extract = { state: "idle" } | { state: "loading" } | { state: "found"; fields: (keyof Fields)[]; hints: Hint[]; demo: boolean } | { state: "unavailable" };
// Messages are stored as functions so they follow the language switch.
type Msg = (t: Dict) => string;

const empty: Fields = { title: "", speaker: "", topic: "", date: "", start: "", end: "", venueId: "", description: "" };

/** Shrink a poster to a small JPEG data URL so the demo store stays light. */
async function shrink(file: File, max = 720): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, fail) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = fail;
      i.src = url;
    });
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * scale);
    c.height = Math.round(img.height * scale);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.8);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function EventForm({ existing }: { existing?: TazkirahEvent }) {
  const router = useRouter();
  const { t } = useLang();
  const uid = useId();
  const editing = Boolean(existing);
  const [step, setStep] = useState<Step>(editing ? "details" : "poster");
  const [venues, setVenues] = useState<Venue[]>([]);
  const [poster, setPoster] = useState<string | null>(existing?.posterUrl ?? null);
  const [extract, setExtract] = useState<Extract>({ state: "idle" });
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<Msg | null>(null);
  const [saving, setSaving] = useState<"publish" | "draft" | "save" | null>(null);
  const submitting = useRef(false);
  const savedDraft = useRef<TazkirahEvent | null>(null);
  const posterRequest = useRef(0);
  const fieldEdits = useRef<Partial<Record<keyof Fields, number>>>({});
  const [fields, setF] = useState<Fields>(() => {
    if (!existing) return empty;
    const s = toInputs(existing.startsAt);
    const e = toInputs(existing.endsAt);
    return {
      title: existing.title,
      speaker: existing.speaker ?? "",
      topic: existing.topic ?? "",
      date: s.date,
      start: s.time,
      end: e.time,
      venueId: existing.venue.id,
      description: existing.description ?? "",
    };
  });

  const [prayer, setPrayer] = useState<PrayerName | null>(null);
  const prayerStart = usePrayerStartTime(prayer, fields.date);
  const f = prayer ? { ...fields, start: prayerStart?.startTime ?? "" } : fields;
  const [posterChecked, setPosterChecked] = useState(false);

  useEffect(() => {
    listVenues().then(setVenues).catch(() => setFormError(() => (d: Dict) => d.errVenues));
  }, []);

  const set = (k: keyof Fields) => (ev: { target: { value: string } }) => {
    if (k === "start") setPrayer(null);
    fieldEdits.current[k] = (fieldEdits.current[k] ?? 0) + 1;
    setF((p) => ({ ...p, [k]: ev.target.value }));
    if (errors[k]) setErrors((p) => ({ ...p, [k]: undefined }));
    setExtract((previous) => previous.state === "found"
      ? { ...previous, fields: previous.fields.filter((field) => field !== k) }
      : previous);
  };

  async function onPoster(file: File | undefined) {
    if (!file || submitting.current) return;
    const request = ++posterRequest.current;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size === 0 || file.size > 5 * 1024 * 1024) {
      setExtract({ state: "idle" });
      setFormError(() => (d: Dict) => d.errImage);
      return;
    }
    const editsAtStart = { ...fieldEdits.current };
    setFormError(null);
    setExtract({ state: "loading" });
    setStep("details");

    let checked: File;
    try {
      checked = (await protectPoster(file)).poster;
      if (request !== posterRequest.current) return;
      const preview = await shrink(checked);
      if (request !== posterRequest.current) return;
      setPoster(preview);
      setPosterChecked(true);
    } catch {
      if (request !== posterRequest.current) return;
      setExtract({ state: "idle" });
      setFormError(() => (d: Dict) => d.errPosterCheck);
      return;
    }

    try {
      const result = await extractPoster(checked);
      if (request !== posterRequest.current) return;
      applySuggestion(result.suggestion, result.demo, editsAtStart);
    } catch {
      if (request === posterRequest.current) setExtract({ state: "unavailable" });
    }
  }

  function applySuggestion(s: PosterReading, demo: boolean, editsAtStart: Partial<Record<keyof Fields, number>>) {
    const next: Partial<Fields> = {};
    const hints: Hint[] = [];
    const suggest = (field: keyof Fields, value: string) => {
      if (fieldEdits.current[field] === editsAtStart[field]) next[field] = value;
    };
    if (s.title) suggest("title", s.title);
    if (s.speaker) suggest("speaker", s.speaker);
    if (s.description) { suggest("description", s.description); hints.push((d) => d.posterSummary); }
    if (s.date && isValidDateYmd(s.date)) suggest("date", s.date);
    else if (s.date) { const x = s.date; hints.push((d) => d.hintDate(x)); }
    if (s.isYearAssumed) hints.push((d) => d.posterYear);
    if (fieldEdits.current.start === editsAtStart.start) {
      setPrayer(s.afterPrayer);
      if (s.afterPrayer) suggest("start", "");
    }
    if (s.time && /^([01]\d|2[0-3]):[0-5]\d$/.test(s.time)) suggest("start", s.time);
    else if (s.time) { const x = s.time; hints.push((d) => d.hintTime(x)); }
    if (s.venueName) {
      const venue = matchVenue(s, venues);
      if (venue) suggest("venueId", venue.id);
      else { const x = describeLocation(s); hints.push((d) => d.hintVenue(x)); suggest("venueId", ""); }
    }
    setF((p) => ({ ...p, ...next }));
    setExtract({ state: "found", fields: Object.keys(next) as (keyof Fields)[], hints, demo });
  }

  function validate(): Errors {
    const e: Errors = {};
    if (!f.title.trim()) e.title = "errTitle";
    if (!isValidDateYmd(f.date)) e.date = "errDate";
    if (!f.start) e.start = "errStart";
    if (f.end && f.start && f.end <= f.start) e.end = "errEnd";
    if (!f.venueId) e.venueId = "errVenue";
    return e;
  }

  function toInput(): EventInput {
    return {
      title: f.title.trim(),
      speaker: f.speaker.trim() || null,
      topic: f.topic.trim() || null,
      description: f.description.trim() || null,
      startsAt: toIso(f.date, f.start),
      endsAt: f.end ? toIso(f.date, f.end) : null,
      venueId: f.venueId,
      // Real poster storage (Supabase Storage) belongs to #6/#7; the demo keeps a small data URL.
      posterUrl: USE_API ? existing?.posterUrl ?? null : poster,
    };
  }

  async function submit(mode: "publish" | "draft" | "save", ev?: FormEvent) {
    ev?.preventDefault();
    if (submitting.current) return;
    setFormError(null);
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      const first = Object.keys(e)[0];
      document.getElementById(`${uid}-${first}`)?.focus();
      return;
    }
    submitting.current = true;
    // Ignore any AI response after the organizer submits their reviewed values.
    ++posterRequest.current;
    if (extract.state === "loading") setExtract({ state: "idle" });
    setSaving(mode);
    try {
      const input = toInput();
      let updated: TazkirahEvent;
      if (existing) {
        updated = await updateEvent(existing.id, input);
      } else if (savedDraft.current) {
        // A previous publish may have succeeded even if its response was lost.
        const latest = await getOrganizerEvent(savedDraft.current.id);
        if (latest.status !== "draft") {
          router.push("/organizer?done=" + (latest.status === "published" ? "published" : "updated"));
          return;
        }
        updated = await updateEvent(latest.id, input);
        savedDraft.current = updated;
      } else {
        updated = await createEvent(input);
        savedDraft.current = updated;
      }
      if (mode === "publish" && updated.status === "draft") {
        await runAction(updated.id, "publish");
      }
      const done = mode === "publish" ? "published" : !editing ? "draft" :
        updated.status === "changed" && existing?.status !== "changed" ? "changed" : "updated";
      router.push(`/organizer?done=${done}`);
    } catch (err) {
      const code = err instanceof StoreError ? err.code : undefined;
      setFormError(() => (d: Dict) => {
        if (savedDraft.current && mode === "publish") return d.errPublishRetry;
        if (code === "UNAUTHORIZED" || code === "FORBIDDEN" || code === "EVENT_CONFLICT" || code === "not_found" || code === "invalid_state") return errorText(d, code);
        return d.errSave;
      });
    } finally {
      submitting.current = false;
      setSaving(null);
    }
  }

  const fromPoster = (k: keyof Fields) => extract.state === "found" && extract.fields.includes(k);
  const field = (k: keyof Fields, label: string, required: boolean, input: React.ReactNode, help?: string) => (
    <div className={`org-field${errors[k] ? " org-field--error" : ""}`}>
      <label htmlFor={`${uid}-${k}`}>
        {label} {required ? <span className="org-req" aria-hidden="true">*</span> : <span className="org-optional">{t.optional}</span>}
        {fromPoster(k) && <span className="org-chip">{t.fromPoster}</span>}
      </label>
      {input}
      {help && !errors[k] && <p className="org-help" id={`${uid}-${k}-help`}>{help}</p>}
      {errors[k] && <p className="org-error" id={`${uid}-${k}-err`}><Icon name="alert" size={16} /> {t[errors[k]!]}</p>}
    </div>
  );
  const aria = (k: keyof Fields, help?: boolean) => ({
    id: `${uid}-${k}`,
    "aria-invalid": errors[k] ? true : undefined,
    "aria-describedby": errors[k] ? `${uid}-${k}-err` : help ? `${uid}-${k}-help` : undefined,
  });

  const significantWarning = existing && (existing.status === "published" || existing.status === "confirmed");

  return (
    <div className="org-form-page">
      <Link href="/organizer" className="org-back"><Icon name="back" size={22} /> {t.backToEvents}</Link>
      <div className="org-page-head">
        <h1>{editing ? t.editEvent : t.createEvent}</h1>
        {existing && <StatusBadge event={existing} />}
      </div>

      {!editing && (
        <ol className="org-steps" aria-label={t.steps}>
          <li className={step === "poster" ? "is-current" : "is-done"} aria-current={step === "poster" ? "step" : undefined}><span>{step === "poster" ? 1 : <Icon name="check" size={16} />}</span> {t.stepPoster}</li>
          <li className={step === "details" ? "is-current" : ""} aria-current={step === "details" ? "step" : undefined}><span>2</span> {t.stepCheck}</li>
          <li><span>3</span> {t.stepPublish}</li>
        </ol>
      )}

      {formError && <p className="org-banner org-banner--error" role="alert"><Icon name="alert" /> {formError(t)}</p>}

      {step === "poster" && (
        <section className="org-poster-step" aria-labelledby="poster-h">
          <h2 id="poster-h">{t.posterQ}</h2>
          <p className="org-lead">{t.posterLead}</p>
          <label className="org-drop">
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => onPoster(e.target.files?.[0])} />
            <Icon name="upload" size={36} />
            <strong>{t.choosePoster}</strong>
            <span>{t.posterFormats}</span>
          </label>
          <button type="button" className="org-btn org-btn--secondary org-btn--block" onClick={() => setStep("details")}>
            <Icon name="edit" /> {t.noPoster}
          </button>
        </section>
      )}

      {step === "details" && (
        <form className="org-form" onSubmit={(e) => submit(editing ? "save" : "publish", e)} noValidate>
          <aside className="org-form__poster">
            {poster ? (
              <>
                <img src={poster} alt={t.posterAlt} />
                {USE_API && poster.startsWith("data:") && <p className="org-help">{t.posterPreviewOnly}</p>}
                <label className="org-btn org-btn--secondary org-btn--block">
                  <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => onPoster(e.target.files?.[0])} />
                  <Icon name="upload" /> {t.changePoster}
                </label>
              </>
            ) : (
              <label className="org-drop org-drop--small">
                <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => onPoster(e.target.files?.[0])} />
                <Icon name="upload" size={28} />
                <strong>{t.addPoster}</strong>
                <span>{t.optionalShort}</span>
              </label>
            )}
          </aside>

          <div className="org-form__fields">
            {extract.state === "loading" && (
              <p className="org-banner org-banner--info" role="status"><Icon name="scan" /> {t.readingPoster}</p>
            )}
            {extract.state === "found" && extract.demo && (
              <p className="org-banner org-banner--warn" role="status">{t.posterDemo}</p>
            )}
            {posterChecked && <p className="org-help">{t.posterSafety}</p>}
            {prayer && <p className="org-banner org-banner--info" role="status">{t.posterPrayer(PRAYER_LABELS[prayer], PRAYER_ZONE_LABEL)} {prayerStart === null && t.posterPrayerFailed}</p>}
            {extract.state === "found" && (
              <div className="org-banner org-banner--info" role="status">
                <Icon name="scan" />
                <div>
                  <strong>{t.foundStrong}</strong> {t.foundBody}
                  {extract.hints.length > 0 && <ul>{extract.hints.map((h, i) => <li key={i}>{h(t)}</li>)}</ul>}
                </div>
              </div>
            )}
            {extract.state === "unavailable" && (
              <p className="org-banner org-banner--warn" role="status"><Icon name="alert" /> {t.aiUnavailable}</p>
            )}
            {significantWarning && (
              <p className="org-banner org-banner--warn"><Icon name="alert" /> {t.significantWarn}</p>
            )}

            {field("title", t.title, true, <input {...aria("title")} value={f.title} onChange={set("title")} placeholder={t.phTitle} autoComplete="off" />)}
            {field("speaker", t.speaker, false, <input {...aria("speaker")} value={f.speaker} onChange={set("speaker")} placeholder={t.phSpeaker} autoComplete="off" />)}
            <div className="org-row">
              {field("date", t.date, true, <input type="date" lang={t.locale} {...aria("date", true)} value={f.date} onChange={set("date")} />, f.date ? longDate(f.date, t.locale) : t.dateHelp)}
              {field("start", t.starts, true, <input type="time" {...aria("start")} value={f.start} onChange={set("start")} />)}
              {field("end", t.ends, false, <input type="time" {...aria("end")} value={f.end} onChange={set("end")} />)}
            </div>
            {field("venueId", t.venue, true, (
              <select {...aria("venueId")} value={f.venueId} onChange={set("venueId")}>
                <option value="">{t.chooseVenue}</option>
                {venues.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
              </select>
            ))}
            {field("topic", t.topic, false, <input {...aria("topic", true)} value={f.topic} onChange={set("topic")} placeholder={t.phTopic} autoComplete="off" />, t.topicHelp)}
            {field("description", t.notes, false, <textarea {...aria("description")} rows={3} value={f.description} onChange={set("description")} placeholder={t.phNotes} />)}

            <div className="org-form__actions">
              {editing ? (
                existing!.status === "draft" ? (
                  <>
                    <button type="button" className="org-btn org-btn--primary org-btn--lg" disabled={!!saving} onClick={() => submit("publish")}>
                      <Icon name="send" size={22} /> {saving === "publish" ? t.publishing : t.savePublish}
                    </button>
                    <button type="submit" className="org-btn org-btn--secondary org-btn--lg" disabled={!!saving}>
                      <Icon name="save" size={22} /> {saving === "save" ? t.saving : t.saveDraft}
                    </button>
                  </>
                ) : (
                  <button type="submit" className="org-btn org-btn--primary org-btn--lg" disabled={!!saving}>
                    <Icon name="save" size={22} /> {saving === "save" ? t.saving : t.saveChanges}
                  </button>
                )
              ) : (
                <>
                  <button type="submit" className="org-btn org-btn--primary org-btn--lg" disabled={!!saving}>
                    <Icon name="send" size={22} /> {saving === "publish" ? t.publishing : t.publishEvent}
                  </button>
                  <button type="button" className="org-btn org-btn--secondary org-btn--lg" disabled={!!saving} onClick={() => submit("draft")}>
                    <Icon name="save" size={22} /> {saving === "draft" ? t.saving : t.saveDraft}
                  </button>
                </>
              )}
            </div>
            {!editing && <p className="org-help">{t.publishHelp1}<strong>{t.badgeWaiting}</strong>{t.publishHelp2}</p>}
          </div>
        </form>
      )}
    </div>
  );
}
