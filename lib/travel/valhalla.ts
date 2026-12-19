import type { Coordinates, TransportMode, TravelOption } from "../contracts";

export const modes = ["walk", "motorcycle", "drive"] as const;
export type RouteMode = (typeof modes)[number];

const costing: Record<RouteMode, string> = {
  walk: "pedestrian", motorcycle: "motorcycle", drive: "auto",
};

export function isCoordinate(value: unknown): value is Coordinates {
  if (!value || typeof value !== "object") return false;
  const point = value as Coordinates;
  return typeof point.latitude === "number" && Number.isFinite(point.latitude) &&
    typeof point.longitude === "number" && Number.isFinite(point.longitude) &&
    Math.abs(point.latitude) <= 90 && Math.abs(point.longitude) <= 180;
}

export function isMode(value: unknown): value is RouteMode {
  return modes.includes(value as RouteMode);
}

export function directionsUrl(origin: Coordinates, destination: Coordinates, mode: TransportMode) {
  const params = new URLSearchParams({
    api: "1",
    origin: origin.latitude + "," + origin.longitude,
    destination: destination.latitude + "," + destination.longitude,
    travelmode: mode === "walk" ? "walking" : mode === "motorcycle" ? "two-wheeler" : "driving",
  });
  return "https://www.google.com/maps/dir/?" + params;
}

interface MatrixCell {
  time?: number | null;
  distance?: number | null;
  to_index?: number;
}

export interface TravelTarget extends Coordinates { id: string }
export interface TravelMatrixItem extends TravelOption { id: string }

export async function travelMatrix(origin: Coordinates, targets: TravelTarget[], mode: RouteMode): Promise<TravelMatrixItem[]> {
  const point = (value: Coordinates) => ({ lat: value.latitude, lon: value.longitude });
  const payload = {
    sources: [point(origin)],
    targets: targets.map(point),
    costing: costing[mode],
    units: "kilometers",
  };
  const endpoint = process.env.VALHALLA_BASE_URL || "https://valhalla1.openstreetmap.de";
  const url = endpoint.replace(/\/$/, "") + "/sources_to_targets?json=" + encodeURIComponent(JSON.stringify(payload));
  const response = await fetch(url, {
    headers: { "User-Agent": "TazHunt-local-travel/0.1" },
    signal: AbortSignal.timeout(12000),
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Routing provider unavailable");
  const result = await response.json() as { sources_to_targets?: MatrixCell[][] };
  const row = result.sources_to_targets?.[0];
  if (!Array.isArray(row)) throw new Error("Invalid routing response");
  return targets.map((target, index) => {
    const cell = row.find(item => item.to_index === index);
    const available = typeof cell?.time === "number" && Number.isFinite(cell.time) && cell.time >= 0 &&
      typeof cell?.distance === "number" && Number.isFinite(cell.distance) && cell.distance >= 0;
    return {
      id: target.id, mode, available,
      durationSeconds: available ? Math.round(cell.time!) : null,
      distanceMeters: available ? Math.round(cell.distance! * 1000) : null,
      directionsUrl: directionsUrl(origin, target, mode),
    };
  });
}
