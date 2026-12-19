import { NextResponse } from "next/server";
import { isCoordinate, isMode, travelMatrix, type TravelTarget } from "@/lib/travel/valhalla";

export async function POST(request: Request) {
  try {
    const payload = await request.json();
    if (!isCoordinate(payload?.origin) || !isMode(payload?.mode) ||
      !Array.isArray(payload?.targets) || payload.targets.length < 1 || payload.targets.length > 20 ||
      !payload.targets.every((target: unknown) => isCoordinate(target) &&
        typeof (target as TravelTarget).id === "string" && (target as TravelTarget).id.length <= 100)) {
      return NextResponse.json({ data: null, error: { code: "INVALID_QUERY", message: "Invalid origin, transport mode or destinations." } }, { status: 400 });
    }
    const data = await travelMatrix(payload.origin, payload.targets, payload.mode);
    return NextResponse.json({ data, error: null });
  } catch {
    return NextResponse.json({ data: null, error: { code: "ROUTE_UNAVAILABLE", message: "Travel times are temporarily unavailable." } }, { status: 503 });
  }
}
