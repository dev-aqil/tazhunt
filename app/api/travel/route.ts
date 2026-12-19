import { NextResponse } from "next/server";
import type { TravelOption } from "@/lib/contracts";
import { directionsUrl, isCoordinate, modes, travelMatrix } from "@/lib/travel/valhalla";

export async function POST(request: Request) {
  let payload: unknown;
  try { payload = await request.json(); } catch {
    return NextResponse.json({ data: null, error: { code: "INVALID_QUERY", message: "Invalid JSON." } }, { status: 400 });
  }
  const { origin, destination } = (payload || {}) as Record<string, unknown>;
  if (!isCoordinate(origin) || !isCoordinate(destination)) {
    return NextResponse.json({ data: null, error: { code: "INVALID_QUERY", message: "Invalid origin or destination." } }, { status: 400 });
  }
  const data: TravelOption[] = [];
  for (const mode of modes) {
    try {
      const [route] = await travelMatrix(origin, [{ ...destination, id: "destination" }], mode);
      const { id, ...option } = route;
      data.push(option);
    } catch {
      data.push({ mode, available: false, durationSeconds: null, distanceMeters: null, directionsUrl: directionsUrl(origin, destination, mode) });
    }
  }
  return NextResponse.json({ data, error: null });
}
