export const MAX_POSTER_BYTES = 5 * 1024 * 1024;
export const POSTER_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export type PosterType = (typeof POSTER_TYPES)[number];

export const POSTER_TYPE_MESSAGE = "Choose a JPG, PNG or WebP image.";
export const POSTER_SIZE_MESSAGE = "That image is over 5 MB. Choose a smaller one.";

/** Quick browser-side check. The server checks the actual bytes again. */
export function posterFileError(file: { type: string; size: number }): string | null {
  if (!(POSTER_TYPES as readonly string[]).includes(file.type)) return POSTER_TYPE_MESSAGE;
  if (file.size === 0) return "That file is empty. Choose another one.";
  if (file.size > MAX_POSTER_BYTES) return POSTER_SIZE_MESSAGE;
  return null;
}

/** Detects the image type from its first bytes, so a renamed file is not trusted. */
export function detectPosterType(bytes: Uint8Array): PosterType | null {
  const startsWith = (signature: number[], offset = 0) =>
    signature.every((value, index) => bytes[offset + index] === value);

  if (startsWith([0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (startsWith([0x52, 0x49, 0x46, 0x46]) && startsWith([0x57, 0x45, 0x42, 0x50], 8)) return "image/webp";
  return null;
}
