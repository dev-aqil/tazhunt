"use client";

import { useEffect, useRef, useState } from "react";
import type { EventInput, Venue } from "../../lib/contracts";
import { requestPosterReading } from "../../lib/poster/client";
import { EMPTY_POSTER_FORM, formFromSuggestion, type PosterForm } from "../../lib/poster/form";
import { posterFileError } from "../../lib/poster/image";
import type { PrayerName } from "../../lib/poster/prayer";
import { PosterReview, type ReviewMode } from "./PosterReview";
import { PosterUpload } from "./PosterUpload";
import styles from "./poster.module.css";

interface PosterImportProps {
  venues: Venue[];
  /** Create the draft event here. Publishing stays a separate action. Throw to show a retry message. */
  onSaveDraft: (event: EventInput, poster: File | null) => Promise<void>;
}

interface Review {
  mode: ReviewMode;
  form: PosterForm;
  venueName: string | null;
  afterPrayer: PrayerName | null;
}

export function PosterImport({ venues, onSaveDraft }: PosterImportProps) {
  const [poster, setPoster] = useState<File | null>(null);
  const [posterPreview, setPosterPreview] = useState<string | null>(null);
  const [review, setReview] = useState<Review | null>(null);
  const [isReading, setIsReading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const activeRead = useRef<AbortController | null>(null);

  useEffect(() => () => activeRead.current?.abort(), []);
  useEffect(() => {
    if (!poster) return;
    const url = URL.createObjectURL(poster);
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
    const result = await requestPosterReading(file, controller.signal);
    if (result.kind === "stopped") return;

    setIsReading(false);
    if (result.kind === "rejected") {
      setUploadError(result.message);
      return;
    }
    setPoster(file);
    setReview(result.kind === "read"
      ? { mode: result.isDemo ? "demo" : "ai", form: formFromSuggestion(result.suggestion, venues), venueName: result.suggestion.venueName, afterPrayer: result.suggestion.afterPrayer }
      : { mode: "unavailable", form: EMPTY_POSTER_FORM, venueName: null, afterPrayer: null });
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
    setReview({ mode: "manual", form: EMPTY_POSTER_FORM, venueName: null, afterPrayer: null });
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
          posterVenueName={review.venueName}
          afterPrayer={review.afterPrayer}
          posterPreview={posterPreview}
          venues={venues}
          onBack={startOver}
          onSave={(event) => onSaveDraft(event, poster)}
        />
      ) : (
        <PosterUpload isReading={isReading} error={uploadError} onPoster={handlePoster} onManual={typeManually} />
      )}
    </section>
  );
}
