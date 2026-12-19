"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState, type FormEvent } from "react";
import type { EventInput, PosterSuggestion, TazkirahEvent, Venue } from "../../lib/contracts";
import { StoreError, USE_API, createEvent, extractPoster, listVenues, runAction, toIso, updateEvent } from "../../lib/organizer/store";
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

type Errors = Partial<Record<keyof Fields, string>>;
type Step = "poster" | "details";
type Extract = { state: "idle" } | { state: "loading" } | { state: "found"; fields: (keyof Fields)[]; hints: string[] } | { state: "unavailable" };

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
  const uid = useId();
  const editing = Boolean(existing);
  const [step, setStep] = useState<Step>(editing ? "details" : "poster");
  const [venues, setVenues] = useState<Venue[]>([]);
  const [poster, setPoster] = useState<string | null>(existing?.posterUrl ?? null);
  const [extract, setExtract] = useState<Extract>({ state: "idle" });
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState<"publish" | "draft" | "save" | null>(null);
  const [f, setF] = useState<Fields>(() => {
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

  useEffect(() => {
    listVenues().then(setVenues).catch(() => setFormError("Couldn't load venues. Refresh the page to try again."));
  }, []);

  const set = (k: keyof Fields) => (ev: { target: { value: string } }) => {
    setF((p) => ({ ...p, [k]: ev.target.value }));
    if (errors[k]) setErrors((p) => ({ ...p, [k]: undefined }));
  };

  async function onPoster(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setFormError("Please choose an image file (JPG or PNG).");
      return;
    }
    setFormError(null);
    setPoster(await shrink(file));
    setExtract({ state: "loading" });
    setStep("details");
    try {
      applySuggestion(await extractPoster(file));
    } catch {
      setExtract({ state: "unavailable" });
    }
  }

  function applySuggestion(s: PosterSuggestion) {
    const next: Partial<Fields> = {};
    const filled: (keyof Fields)[] = [];
    const hints: string[] = [];
    if (s.title) { next.title = s.title; filled.push("title"); }
    if (s.speaker) { next.speaker = s.speaker; filled.push("speaker"); }
    if (s.description) { next.description = s.description; filled.push("description"); }
    // Only accept unambiguous formats; otherwise show the raw text as a hint, never guess.
    if (s.date && /^\d{4}-\d{2}-\d{2}$/.test(s.date)) { next.date = s.date; filled.push("date"); } else if (s.date) hints.push(`Poster date: "${s.date}"`);
    if (s.time && /^\d{2}:\d{2}$/.test(s.time)) { next.start = s.time; filled.push("start"); } else if (s.time) hints.push(`Poster time: "${s.time}"`);
    if (s.venueName) {
      const match = venues.find((v) => v.name.toLowerCase().includes(s.venueName!.toLowerCase()) || s.venueName!.toLowerCase().includes(v.name.toLowerCase().replace(" (demo)", "")));
      if (match) { next.venueId = match.id; filled.push("venueId"); } else hints.push(`Poster venue: "${s.venueName}". Pick the matching venue.`);
    }
    setF((p) => ({ ...p, ...next }));
    setExtract({ state: "found", fields: filled, hints });
  }

  function validate(): Errors {
    const e: Errors = {};
    if (!f.title.trim()) e.title = "Enter a title, for example “Kuliah Maghrib”.";
    if (!f.date) e.date = "Choose the date.";
    if (!f.start) e.start = "Choose the start time.";
    if (f.end && f.start && f.end <= f.start) e.end = "End time must be after the start time.";
    if (!f.venueId) e.venueId = "Choose where it takes place.";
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
    setFormError(null);
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      const first = Object.keys(e)[0];
      document.getElementById(`${uid}-${first}`)?.focus();
      return;
    }
    setSaving(mode);
    try {
      if (existing) {
        const updated = await updateEvent(existing.id, toInput());
        if (mode === "publish" && updated.status === "draft") await runAction(existing.id, "publish");
        const done = mode === "publish" ? "published" : updated.status === "changed" && existing.status !== "changed" ? "changed" : "updated";
        router.push(`/organizer?done=${done}`);
      } else {
        const created = await createEvent(toInput());
        if (mode === "publish") await runAction(created.id, "publish");
        router.push(`/organizer?done=${mode === "publish" ? "published" : "draft"}`);
      }
    } catch (err) {
      setFormError(err instanceof StoreError ? err.message : "Couldn't save. Check your connection and try again.");
      setSaving(null);
    }
  }

  const fromPoster = (k: keyof Fields) => extract.state === "found" && extract.fields.includes(k);
  const field = (k: keyof Fields, label: string, required: boolean, input: React.ReactNode, help?: string) => (
    <div className={`org-field${errors[k] ? " org-field--error" : ""}`}>
      <label htmlFor={`${uid}-${k}`}>
        {label} {required ? <span className="org-req" aria-hidden="true">*</span> : <span className="org-optional">(optional)</span>}
        {fromPoster(k) && <span className="org-chip">From poster · please check</span>}
      </label>
      {input}
      {help && !errors[k] && <p className="org-help" id={`${uid}-${k}-help`}>{help}</p>}
      {errors[k] && <p className="org-error" id={`${uid}-${k}-err`}><Icon name="alert" size={16} /> {errors[k]}</p>}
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
      <Link href="/organizer" className="org-back"><Icon name="back" size={22} /> Back to my events</Link>
      <div className="org-page-head">
        <h1>{editing ? "Edit event" : "Create event"}</h1>
        {existing && <StatusBadge event={existing} />}
      </div>

      {!editing && (
        <ol className="org-steps" aria-label="Steps">
          <li className={step === "poster" ? "is-current" : "is-done"} aria-current={step === "poster" ? "step" : undefined}><span>{step === "poster" ? 1 : <Icon name="check" size={16} />}</span> Poster</li>
          <li className={step === "details" ? "is-current" : ""} aria-current={step === "details" ? "step" : undefined}><span>2</span> Check details</li>
          <li><span>3</span> Publish</li>
        </ol>
      )}

      {formError && <p className="org-banner org-banner--error" role="alert"><Icon name="alert" /> {formError}</p>}

      {step === "poster" && (
        <section className="org-poster-step" aria-labelledby="poster-h">
          <h2 id="poster-h">Have a poster for this event?</h2>
          <p className="org-lead">Upload it and we&apos;ll try to fill in the details for you. You&apos;ll check everything before it goes live.</p>
          <label className="org-drop">
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => onPoster(e.target.files?.[0])} />
            <Icon name="upload" size={36} />
            <strong>Choose poster image</strong>
            <span>JPG or PNG, a phone photo is fine</span>
          </label>
          <button type="button" className="org-btn org-btn--secondary org-btn--block" onClick={() => setStep("details")}>
            <Icon name="edit" /> No poster, I&apos;ll type the details
          </button>
        </section>
      )}

      {step === "details" && (
        <form className="org-form" onSubmit={(e) => submit(editing ? "save" : "publish", e)} noValidate>
          <aside className="org-form__poster">
            {poster ? (
              <>
                <img src={poster} alt="Uploaded event poster" />
                <label className="org-btn org-btn--secondary org-btn--block">
                  <input type="file" accept="image/*" className="sr-only" onChange={(e) => onPoster(e.target.files?.[0])} />
                  <Icon name="upload" /> Change poster
                </label>
              </>
            ) : (
              <label className="org-drop org-drop--small">
                <input type="file" accept="image/*" className="sr-only" onChange={(e) => onPoster(e.target.files?.[0])} />
                <Icon name="upload" size={28} />
                <strong>Add poster</strong>
                <span>Optional</span>
              </label>
            )}
          </aside>

          <div className="org-form__fields">
            {extract.state === "loading" && (
              <p className="org-banner org-banner--info" role="status"><Icon name="scan" /> Reading your poster…</p>
            )}
            {extract.state === "found" && (
              <div className="org-banner org-banner--info" role="status">
                <Icon name="scan" />
                <div>
                  <strong>We filled in what we could read.</strong> Please check each field marked &ldquo;From poster&rdquo; and complete the rest.
                  {extract.hints.length > 0 && <ul>{extract.hints.map((h) => <li key={h}>{h}</li>)}</ul>}
                </div>
              </div>
            )}
            {extract.state === "unavailable" && (
              <p className="org-banner org-banner--warn" role="status">
                <Icon name="alert" /> Auto-fill isn&apos;t available right now. Please type the details. Your poster is still attached.
              </p>
            )}
            {significantWarning && (
              <p className="org-banner org-banner--warn"><Icon name="alert" /> If you change the date, time or venue, you&apos;ll need to confirm the event again.</p>
            )}

            {field("title", "Title", true, <input {...aria("title")} value={f.title} onChange={set("title")} placeholder="e.g. Kuliah Maghrib" autoComplete="off" />)}
            {field("speaker", "Speaker", false, <input {...aria("speaker")} value={f.speaker} onChange={set("speaker")} placeholder="e.g. Ustaz Mirza bin Ahmad" autoComplete="off" />)}
            <div className="org-row">
              {field("date", "Date", true, <input type="date" {...aria("date", true)} value={f.date} onChange={set("date")} />, f.date ? longDate(f.date) : "Tap to pick from the calendar")}
              {field("start", "Starts", true, <input type="time" {...aria("start")} value={f.start} onChange={set("start")} />)}
              {field("end", "Ends", false, <input type="time" {...aria("end")} value={f.end} onChange={set("end")} />)}
            </div>
            {field("venueId", "Venue", true, (
              <select {...aria("venueId")} value={f.venueId} onChange={set("venueId")}>
                <option value="">Choose a venue…</option>
                {venues.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
              </select>
            ))}
            {field("topic", "Topic", false, <input {...aria("topic", true)} value={f.topic} onChange={set("topic")} placeholder="e.g. Tafsir, Fiqh, Sirah" autoComplete="off" />, "Helps students search for it.")}
            {field("description", "Notes for students", false, <textarea {...aria("description", true)} rows={3} value={f.description} onChange={set("description")} placeholder="e.g. Open to all. Light refreshments after." />)}

            <div className="org-form__actions">
              {editing ? (
                <>
                  {existing!.status === "draft" ? (
                    <>
                      <button type="button" className="org-btn org-btn--primary org-btn--lg" disabled={!!saving} onClick={() => submit("publish")}>
                        <Icon name="send" size={22} /> {saving === "publish" ? "Publishing…" : "Save & publish"}
                      </button>
                      <button type="submit" className="org-btn org-btn--secondary org-btn--lg" disabled={!!saving}>
                        <Icon name="save" size={22} /> {saving === "save" ? "Saving…" : "Save draft"}
                      </button>
                    </>
                  ) : (
                    <button type="submit" className="org-btn org-btn--primary org-btn--lg" disabled={!!saving}>
                      <Icon name="save" size={22} /> {saving === "save" ? "Saving…" : "Save changes"}
                    </button>
                  )}
                </>
              ) : (
                <>
                  <button type="submit" className="org-btn org-btn--primary org-btn--lg" disabled={!!saving}>
                    <Icon name="send" size={22} /> {saving === "publish" ? "Publishing…" : "Publish event"}
                  </button>
                  <button type="button" className="org-btn org-btn--secondary org-btn--lg" disabled={!!saving} onClick={() => submit("draft")}>
                    <Icon name="save" size={22} /> {saving === "draft" ? "Saving…" : "Save draft"}
                  </button>
                </>
              )}
            </div>
            {!editing && <p className="org-help">Publishing makes it visible to students as <strong>Not confirmed yet</strong>. Confirm it closer to the day from your dashboard.</p>}
          </div>
        </form>
      )}
    </div>
  );
}
