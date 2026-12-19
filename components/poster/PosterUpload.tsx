import { POSTER_TYPES } from "../../lib/poster/image";
import styles from "./poster.module.css";

interface PosterUploadProps {
  isReading: boolean;
  error: string | null;
  onPoster: (file: File) => void;
  onManual: () => void;
}

export function PosterUpload({ isReading, error, onPoster, onManual }: PosterUploadProps) {
  return (
    <div className={styles.upload}>
      <div className={styles.dropzone}>
        <h2>Add your event poster</h2>
        <p id="poster-help">JPG, PNG or WebP, up to 5 MB. We blur QR codes and bank details.</p>
        <label className={styles.primary} data-busy={isReading}>
          {isReading ? "Checking your poster…" : "Choose poster"}
          <input
            className={styles.fileInput}
            type="file"
            accept={POSTER_TYPES.join(",")}
            aria-describedby="poster-help poster-error"
            disabled={isReading}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) onPoster(file);
            }}
          />
        </label>
        <p id="poster-error" className={styles.error} role="alert">{error}</p>
      </div>
      <button type="button" className={styles.secondary} onClick={onManual}>Type details myself</button>
    </div>
  );
}
