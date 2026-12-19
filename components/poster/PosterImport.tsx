"use client";

import { useEffect, useRef, useState } from "react";
import type { Venue } from "../../lib/contracts";
import { requestPosterReading } from "../../lib/poster/client";
import { EMPTY_POSTER_FORM, formFromSuggestion, type PosterEvent, type PosterForm } from "../../lib/poster/form";
import { posterFileError } from "../../lib/poster/image";
import type { PrayerName } from "../../lib/poster/prayer";
import { protectPoster, type ProtectedPoster } from "../../lib/poster/protect";
import { describeLocation, type ChosenVenue } from "../../lib/poster/venue";
import { PosterReview, type ReviewMode } from "./PosterReview";
import { PosterUpload } from "./PosterUpload";
import styles from "./poster.module.css";

const CHECK_FAILED = "We couldn't check this poster for QR codes and bank details, so we didn't use it. Try again, or type the details yourself.";

interface PosterImportProps {
  venues: Venue[];
  /** Create the draft event here, adding `venue.newVenue` to the venues first when it is set. Publishing stays a separate action. Throw to show a retry message. */
  onSaveDraft: (event: PosterEvent, venue: ChosenVenue, poster: File | null) => Promise<void>;
}

interface Review {
  mode: ReviewMode;
  form: PosterForm;
  afterPrayer: PrayerName | null;
  isPrayerInTitle: boolean;
  isYearAssumed: boolean;
}

const EMPTY_REVIEW = { form: EMPTY_POSTER_FORM, afterPrayer: null, isPrayerInTitle: false, isYearAssumed: false };

function safetyNote({ hasBlurredQr, hasBlurredBankDetails }: ProtectedPoster): string {
  const blurred = [hasBlurredQr && "a QR code", hasBlurredBankDetails && "bank details"].filter(Boolean).join(" and ");
  return blurred
    ? `For safety, we blurred ${blurred}. Check that nothing private is still showing.`
    : "We didn't find a QR code or bank details. Check that nothing private is showing.";
}

export function PosterImport({ venues, onSaveDraft }: PosterImportProps) {
  const [poster, setPoster] = useState<ProtectedPoster | null>(null);
  const [posterPreview, setPosterPreview] = useState<string | null>(null);
  const [review, setReview] = useState<Review | null>(null);
  const [isReading, setIsReading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const activeRead = useRef<AbortController | null>(null);

  useEffect(() => () => activeRead.current?.abort(), []);
  useEffect(() => {
    if (!poster) return;
    const url = URL.createObjectURL(poster.poster);
    setPosterPreview(url);
    return () => {
      URL.revokeObjectURL(url);
      setPosterPreview(null);
    };
  }, [poster]);

  async function handlePoster(file: File) {
    const problem = posterFileError(file);
    setUploadError(problem);
    if (problem) return;

    const controller = new AbortController();
    activeRead.current?.abort();
    activeRead.current = controller;
    setIsReading(true);

    let checked: ProtectedPoster;
    try {
      checked = await protectPoster(file);
    } catch (error) {
      if (controller.signal.aborted) return;
      console.error("Poster safety check failed", error);
      setIsReading(false);
      setUploadError(CHECK_FAILED);
      return;
    }
    if (controller.signal.aborted) return;

    const result = await requestPosterReading(checked.poster, controller.signal);
    if (result.kind === "stopped") return;

    setIsReading(false);
    if (result.kind === "rejected") {
      setUploadError(result.message);
      return;
    }
    setPoster(checked);
    setReview(result.kind === "read"
      ? { mode: result.isDemo ? "demo" : "ai", form: formFromSuggestion(result.suggestion, describeLocation(result.suggestion)), afterPrayer: result.suggestion.afterPrayer, isPrayerInTitle: result.suggestion.isPrayerInTitle, isYearAssumed: result.suggestion.isYearAssumed }
      : { ...EMPTY_REVIEW, mode: "unavailable" });
  }

  function startOver() {
    activeRead.current?.abort();
    setIsReading(false);
    setUploadError(null);
    setPoster(null);
    setReview(null);
  }

  function typeManually() {
    startOver();
    setReview({ ...EMPTY_REVIEW, mode: "manual" });
  }

  return (
    <section className={styles.root} aria-label="Create event from poster">
      <ol className={styles.steps}>
        <li aria-current={review ? undefined : "step"}><b>1</b>Upload poster</li>
        <li aria-current={review ? "step" : undefined}><b>2</b>Review and save</li>
      </ol>
      {review ? (
        <PosterReview
          mode={review.mode}
          initialForm={review.form}
          afterPrayer={review.afterPrayer}
          isPrayerInTitle={review.isPrayerInTitle}
          isYearAssumed={review.isYearAssumed}
          posterPreview={posterPreview}
          posterSafetyNote={poster && safetyNote(poster)}
          venues={venues}
          onBack={startOver}
          onSave={(event, venue) => onSaveDraft(event, venue, poster?.poster ?? null)}
        />
      ) : (
        <PosterUpload isReading={isReading} error={uploadError} onPoster={handlePoster} onManual={typeManually} />
      )}
    </section>
  );
}
