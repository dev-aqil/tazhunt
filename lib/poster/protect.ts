import { findBankDetails, type Box, type TextLine } from "./bank-details";
import { MAX_POSTER_BYTES } from "./image";
import { findQrPatterns } from "./qr-pattern";

export interface ProtectedPoster {
  /** Use this file everywhere instead of the original. It is the original when nothing had to be blurred. */
  poster: File;
  hasBlurredQr: boolean;
  hasBlurredBankDetails: boolean;
}

/** Files copied from node_modules by scripts/copy-poster-scanner.mjs. */
const SCANNER_PATH = "/poster-scanner";
const SCAN_TIMEOUT_MS = 45_000;
/** Small posters are enlarged so small print can be read. Very large ones are reduced for speed. */
const MIN_SCAN_SIDE = 1600;
const MAX_SCAN_SIDE = 2600;
/** Finding one QR code can hide another, so look again after each blur. */
const MAX_QR_PASSES = 4;
const JPEG_QUALITIES = [0.9, 0.75, 0.6];

/**
 * Blurs QR codes and bank details on a poster, in the browser, before it is uploaded anywhere.
 * Throws if the poster could not be fully checked, so an unchecked poster is never used by mistake.
 */
export async function protectPoster(original: File): Promise<ProtectedPoster> {
  const canvas = await drawPoster(original);
  // Look for QR patterns first, because blurring a scanned code can hide the marks of one beside it.
  const patterns = findQrPatterns(toGray(canvas), canvas.width, canvas.height);
  const hasScannedQr = await blurQrCodes(canvas);
  patterns.forEach((area) => blurArea(canvas, area));
  const hasBlurredQr = hasScannedQr || patterns.length > 0;
  const bankDetails = findBankDetails(await readLines(canvas));
  bankDetails.forEach((area) => blurArea(canvas, area));

  const hasBlurredBankDetails = bankDetails.length > 0;
  const poster = hasBlurredQr || hasBlurredBankDetails ? await toFile(canvas, original.name) : original;
  return { poster, hasBlurredQr, hasBlurredBankDetails };
}

const context = (canvas: HTMLCanvasElement) => canvas.getContext("2d", { willReadFrequently: true })!;

function createCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
}

async function drawPoster(file: File): Promise<HTMLCanvasElement> {
  const image = await createImageBitmap(file);
  const longestSide = Math.max(image.width, image.height);
  const scale = Math.min(Math.max(longestSide, MIN_SCAN_SIDE), MAX_SCAN_SIDE) / longestSide;
  const canvas = createCanvas(image.width * scale, image.height * scale);
  const target = context(canvas);
  target.fillStyle = "#fff";
  target.fillRect(0, 0, canvas.width, canvas.height);
  target.imageSmoothingQuality = "high";
  target.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return canvas;
}

function toGray(canvas: HTMLCanvasElement): Uint8ClampedArray {
  const { data } = context(canvas).getImageData(0, 0, canvas.width, canvas.height);
  return Uint8ClampedArray.from({ length: data.length / 4 }, (_, index) =>
    0.299 * data[index * 4] + 0.587 * data[index * 4 + 1] + 0.114 * data[index * 4 + 2]);
}

async function blurQrCodes(canvas: HTMLCanvasElement): Promise<boolean> {
  const { prepareZXingModule, readBarcodes } = await import("zxing-wasm/reader");
  prepareZXingModule({ overrides: { locateFile: (file: string) => `${SCANNER_PATH}/${file}` } });

  for (let pass = 0; pass < MAX_QR_PASSES; pass++) {
    const pixels = context(canvas).getImageData(0, 0, canvas.width, canvas.height);
    // returnErrors also reports codes that are visible but damaged.
    const codes = await readBarcodes(pixels, { formats: ["QRCode"], tryHarder: true, returnErrors: true });
    if (codes.length === 0) return pass > 0;
    for (const { position } of codes) {
      const corners = [position.topLeft, position.topRight, position.bottomLeft, position.bottomRight];
      const xs = corners.map((corner) => corner.x);
      const ys = corners.map((corner) => corner.y);
      blurArea(canvas, { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) });
    }
  }
  return true;
}

async function readLines(canvas: HTMLCanvasElement): Promise<TextLine[]> {
  const { createWorker, OEM, PSM } = await import("tesseract.js");
  let expire: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    expire = setTimeout(() => reject(new Error("Reading the poster text took too long.")), SCAN_TIMEOUT_MS);
  });
  const starting = createWorker("eng", OEM.LSTM_ONLY, {
    workerPath: `${SCANNER_PATH}/worker.min.js`, corePath: SCANNER_PATH, langPath: SCANNER_PATH, workerBlobURL: false,
  });

  try {
    const worker = await Promise.race([starting, timeout]);
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
    const { data } = await Promise.race([worker.recognize(canvas, {}, { blocks: true, text: false }), timeout]);
    return (data.blocks ?? []).flatMap((block) => block.paragraphs).flatMap((paragraph) => paragraph.lines)
      .map(({ text, bbox }) => ({ text, box: bbox }));
  } finally {
    clearTimeout(expire!);
    starting.then((worker) => worker.terminate(), () => undefined);
  }
}

/**
 * Replaces an area with a handful of averaged colours, smoothly enlarged. It looks like a blur, but the
 * original pixels are gone, so it cannot be sharpened back the way a light blur can.
 */
function blurArea(canvas: HTMLCanvasElement, area: Box) {
  const margin = 0.25 * Math.min(area.x1 - area.x0, area.y1 - area.y0) + 4;
  const x = Math.max(0, Math.floor(area.x0 - margin));
  const y = Math.max(0, Math.floor(area.y0 - margin));
  const width = Math.min(canvas.width, Math.ceil(area.x1 + margin)) - x;
  const height = Math.min(canvas.height, Math.ceil(area.y1 + margin)) - y;
  if (width <= 0 || height <= 0) return;

  const { data } = context(canvas).getImageData(x, y, width, height);
  const columns = Math.min(5, Math.max(2, Math.round((width / height) * 2)));
  const rows = Math.min(5, Math.max(2, Math.round((height / width) * 2)));
  const sums = Array.from({ length: columns * rows }, () => [0, 0, 0, 0]);
  for (let row = 0; row < height; row++) {
    for (let column = 0; column < width; column++) {
      const sum = sums[Math.floor((row * rows) / height) * columns + Math.floor((column * columns) / width)];
      const pixel = (row * width + column) * 4;
      sum[0] += data[pixel];
      sum[1] += data[pixel + 1];
      sum[2] += data[pixel + 2];
      sum[3] += 1;
    }
  }

  const small = createCanvas(columns, rows);
  const averages = sums.flatMap(([red, green, blue, count]) => [red / count, green / count, blue / count, 255]);
  context(small).putImageData(new ImageData(new Uint8ClampedArray(averages), columns, rows), 0, 0);
  const target = context(canvas);
  target.imageSmoothingEnabled = true;
  target.drawImage(small, 0, 0, columns, rows, x, y, width, height);
}

async function toFile(canvas: HTMLCanvasElement, originalName: string): Promise<File> {
  for (const quality of JPEG_QUALITIES) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (blob && blob.size <= MAX_POSTER_BYTES) {
      return new File([blob], `${originalName.replace(/\.[^.]+$/, "")}.jpg`, { type: "image/jpeg" });
    }
  }
  throw new Error("The blurred poster could not be saved.");
}
