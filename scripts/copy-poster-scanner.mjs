// Copies the QR and text-recognition files into public/, so posters are scanned without any third-party server.
import { cp, mkdir } from "node:fs/promises";

const target = new URL("../public/poster-scanner/", import.meta.url);
const modules = new URL("../node_modules/", import.meta.url);

const files = [
  "tesseract.js/dist/worker.min.js",
  "tesseract.js-core/tesseract-core-lstm.wasm.js",
  "tesseract.js-core/tesseract-core-simd-lstm.wasm.js",
  "tesseract.js-core/tesseract-core-relaxedsimd-lstm.wasm.js",
  "@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz",
  "zxing-wasm/dist/reader/zxing_reader.wasm",
];

await mkdir(target, { recursive: true });
await Promise.all(files.map((file) => cp(new URL(file, modules), new URL(file.split("/").at(-1), target))));
