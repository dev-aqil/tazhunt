import type { Box } from "./bank-details";

/**
 * Finds areas that look like a QR code even when it cannot be scanned, for example because part of it is cut
 * off. It looks for the square corner marks, then checks for the dotted pattern beside them.
 */

interface Point {
  x: number;
  y: number;
}

/** A corner mark. `module` is the size of one QR dot in pixels. */
interface Mark extends Point {
  module: number;
  hits: number;
}

interface Bitmap {
  dark: Uint8Array;
  width: number;
  height: number;
}

/** Dark, light, dark, light, dark widths across a corner mark, in dots. */
const MARK_RATIO = [1, 1, 3, 1, 1];
const MARK_DOTS = 7;
const MIN_DOT_PIXELS = 1.2;
const MAX_MARKS = 80;
const CONTRAST = 6;
/** Neighbouring dots differ about half the time in a QR code, and far less often in text or pictures. */
const MIN_CHANGE = 0.3;
/** A single corner mark is weaker evidence, so ask for a clearer pattern. */
const MIN_CHANGE_SINGLE = 0.38;
const MIN_SAMPLES = 80;
const SMALLEST_QR_DOTS = 21;
const LARGEST_QR_DOTS = 177;

export function findQrPatterns(gray: Uint8ClampedArray, width: number, height: number): Box[] {
  return [gray, gray.map((value) => 255 - value)].flatMap((tones) => {
    const image = toBitmap(tones, width, height);
    return findAreas(image, findMarks(image));
  });
}

/** Compares each pixel with its surroundings, so colour and uneven backgrounds do not matter. */
function toBitmap(gray: Uint8ClampedArray, width: number, height: number): Bitmap {
  const stride = width + 1;
  const sums = new Float64Array(stride * (height + 1));
  for (let y = 0; y < height; y++) {
    let row = 0;
    for (let x = 0; x < width; x++) {
      row += gray[y * width + x];
      sums[(y + 1) * stride + x + 1] = sums[y * stride + x + 1] + row;
    }
  }
  const reach = Math.max(8, Math.round(Math.max(width, height) / 16));
  const dark = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    const top = Math.max(0, y - reach);
    const bottom = Math.min(height, y + reach + 1);
    for (let x = 0; x < width; x++) {
      const left = Math.max(0, x - reach);
      const right = Math.min(width, x + reach + 1);
      const sum = sums[bottom * stride + right] - sums[top * stride + right] - sums[bottom * stride + left] + sums[top * stride + left];
      dark[y * width + x] = gray[y * width + x] + CONTRAST < sum / ((bottom - top) * (right - left)) ? 1 : 0;
    }
  }
  return { dark, width, height };
}

/** Returns the dot size when five run lengths fit a corner mark. */
function markModule(runs: number[]): number | null {
  const module = runs.reduce((total, run) => total + run, 0) / MARK_DOTS;
  if (module < MIN_DOT_PIXELS) return null;
  return runs.every((run, index) => Math.abs(run - MARK_RATIO[index] * module) <= 0.6 * module * Math.sqrt(MARK_RATIO[index])) ? module : null;
}

/** Measures the five runs through a point along one axis, starting from the mark's dark centre. */
function measureMark({ dark, width, height }: Bitmap, x: number, y: number, isVertical: boolean) {
  const limit = isVertical ? height : width;
  const start = isVertical ? y : x;
  const at = (position: number) => (isVertical ? dark[position * width + x] : dark[y * width + position]);
  if (!at(start)) return null;

  const walk = (step: number) => {
    const runs = [0, 0, 0];
    let position = start;
    for (let index = 0; index < 3; index++) {
      const colour = index === 1 ? 0 : 1;
      while (position >= 0 && position < limit && at(position) === colour) {
        runs[index]++;
        position += step;
      }
    }
    return runs;
  };
  const before = walk(-1);
  const after = walk(1);
  const module = markModule([before[2], before[1], before[0] + after[0] - 1, after[1], after[2]]);
  return module ? { module, centre: start + (after[0] - before[0]) / 2 } : null;
}

function findMarks(image: Bitmap): Mark[] {
  const { dark, width, height } = image;
  let marks: Mark[] = [];
  for (let y = 0; y < height; y++) {
    const edges = [0];
    for (let x = 1; x < width; x++) if (dark[y * width + x] !== dark[y * width + x - 1]) edges.push(x);
    edges.push(width);

    for (let index = 0; index + 5 < edges.length; index++) {
      if (!dark[y * width + edges[index]]) continue;
      const runs = MARK_RATIO.map((_, run) => edges[index + run + 1] - edges[index + run]);
      if (!markModule(runs)) continue;
      const vertical = measureMark(image, Math.floor((edges[index + 2] + edges[index + 3]) / 2), y, true);
      if (!vertical) continue;
      const middle = Math.round(vertical.centre);
      const horizontal = measureMark(image, Math.floor((edges[index + 2] + edges[index + 3]) / 2), middle, false);
      if (!horizontal || Math.max(horizontal.module, vertical.module) > 1.5 * Math.min(horizontal.module, vertical.module)) continue;

      const found = { x: horizontal.centre, y: vertical.centre, module: (horizontal.module + vertical.module) / 2, hits: 1 };
      const known = marks.findIndex((mark) => Math.hypot(mark.x - found.x, mark.y - found.y) < 3 * mark.module);
      marks = known < 0 ? [...marks, found] : marks.map((mark, at) => (at === known ? { ...mark, hits: mark.hits + 1 } : mark));
    }
  }
  return marks.filter((mark) => mark.hits >= 2).sort((a, b) => b.hits / b.module - a.hits / a.module).slice(0, MAX_MARKS);
}

/** A rectangle from a corner along two directions, with lengths in dots. */
interface Patch {
  corner: Point;
  along: Point;
  across: Point;
  module: number;
  length: number;
  depth: number;
}

/** How often neighbouring dots differ, taking the weaker of the two directions. Zero when too little is visible. */
function changeRate({ dark, width, height }: Bitmap, { corner, along, across, module, length, depth }: Patch): number {
  const sample = (i: number, j: number): number | null => {
    const x = Math.round(corner.x + ((i + 0.5) * along.x + (j + 0.5) * across.x) * module);
    const y = Math.round(corner.y + ((i + 0.5) * along.y + (j + 0.5) * across.y) * module);
    return x >= 0 && y >= 0 && x < width && y < height ? dark[y * width + x] : null;
  };
  const changes = [0, 0];
  const pairs = [0, 0];
  for (let i = 0; i < length; i++) {
    for (let j = 0; j < depth; j++) {
      const here = sample(i, j);
      if (here === null) continue;
      [i + 1 < length ? sample(i + 1, j) : null, j + 1 < depth ? sample(i, j + 1) : null].forEach((next, direction) => {
        if (next === null) return;
        pairs[direction]++;
        if (next !== here) changes[direction]++;
      });
    }
  }
  return Math.min(...pairs) < MIN_SAMPLES ? 0 : Math.min(changes[0] / pairs[0], changes[1] / pairs[1]);
}

const offset = (from: Point, along: Point, across: Point, a: number, b: number): Point => ({
  x: from.x + along.x * a + across.x * b, y: from.y + along.y * a + across.y * b,
});

function toBox({ corner, along, across, module, length, depth }: Patch): Box {
  const corners = [[0, 0], [length, 0], [0, depth], [length, depth]]
    .map(([a, b]) => offset(corner, along, across, a * module, b * module));
  const xs = corners.map((point) => point.x);
  const ys = corners.map((point) => point.y);
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
}

/** Two marks share a side or a diagonal of the code. Keeps whichever square holds the dotted pattern. */
function squareFromPair(image: Bitmap, a: Mark, b: Mark): Patch | null {
  const module = (a.module + b.module) / 2;
  const distance = Math.hypot(b.x - a.x, b.y - a.y);
  const dots = distance / module + MARK_DOTS;
  if (Math.max(a.module, b.module) > 1.4 * Math.min(a.module, b.module) || dots < 0.75 * SMALLEST_QR_DOTS || dots > LARGEST_QR_DOTS) return null;

  const along = { x: (b.x - a.x) / distance, y: (b.y - a.y) / distance };
  const across = { x: -along.y, y: along.x };
  const back = { x: -across.x, y: -across.y };
  const half = MARK_DOTS / 2 * module;
  const turned = { x: (along.x - across.x) / Math.SQRT2, y: (along.y - across.y) / Math.SQRT2 };
  const turnedAcross = { x: -turned.y, y: turned.x };
  const side = Math.round(dots);
  const diagonalSide = Math.round(distance / Math.SQRT2 / module + MARK_DOTS);
  const squares: Patch[] = [
    { corner: offset(a, along, across, -half, -half), along, across, module, length: side, depth: side },
    { corner: offset(a, along, back, -half, -half), along, across: back, module, length: side, depth: side },
    { corner: offset(a, turned, turnedAcross, -half, -half), along: turned, across: turnedAcross, module, length: diagonalSide, depth: diagonalSide },
  ];
  const rated = squares.map((square) => ({ square, rate: changeRate(image, square) })).sort((x, y) => y.rate - x.rate)[0];
  return rated.rate >= MIN_CHANGE ? rated.square : null;
}

/** With only one mark visible, grows outwards for as long as the dotted pattern continues. */
function squareFromSingle(image: Bitmap, mark: Mark): Patch | null {
  const { module } = mark;
  const half = MARK_DOTS / 2 * module;
  const directions = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  const rated = directions.map(([right, down]) => {
    const along = { x: right, y: 0 };
    const across = { x: 0, y: down };
    const square: Patch = { corner: offset(mark, along, across, -half, -half), along, across, module, length: SMALLEST_QR_DOTS, depth: SMALLEST_QR_DOTS };
    return { square, rate: changeRate(image, square) };
  }).sort((x, y) => y.rate - x.rate)[0];
  if (rated.rate < MIN_CHANGE_SINGLE) return null;

  const step = 4;
  let square = rated.square;
  while (square.length + step <= LARGEST_QR_DOTS) {
    const { corner, along, across, length } = square;
    const nextAlong = { ...square, corner: offset(corner, along, across, length * module, 0), length: step };
    const nextAcross = { ...square, corner: offset(corner, along, across, 0, length * module), depth: step };
    if (Math.max(changeRate(image, nextAlong), changeRate(image, nextAcross)) < MIN_CHANGE) break;
    square = { ...square, length: length + step, depth: length + step };
  }
  return square;
}

function findAreas(image: Bitmap, marks: Mark[]): Box[] {
  const pairs = marks.flatMap((a, index) => marks.slice(index + 1).flatMap((b) => squareFromPair(image, a, b) ?? [])).map(toBox);
  const isCovered = ({ x, y }: Mark) => pairs.some((box) => x >= box.x0 && x <= box.x1 && y >= box.y0 && y <= box.y1);
  const singles = marks.filter((mark) => !isCovered(mark)).flatMap((mark) => squareFromSingle(image, mark) ?? []).map(toBox);
  return [...pairs, ...singles];
}
