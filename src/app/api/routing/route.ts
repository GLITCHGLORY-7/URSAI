import { NextResponse } from "next/server";
import type { Coordinates } from "@/types/ursai";

export const maxDuration = 15;

const serverRouteCache = new Map<
  string,
  { waypoints: Coordinates[]; distanceMeters: number; durationSeconds: number }
>();

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const fromLat = Number(searchParams.get("fromLat"));
  const fromLng = Number(searchParams.get("fromLng"));
  const toLat = Number(searchParams.get("toLat"));
  const toLng = Number(searchParams.get("toLng"));

  if (
    !Number.isFinite(fromLat) ||
    !Number.isFinite(fromLng) ||
    !Number.isFinite(toLat) ||
    !Number.isFinite(toLng)
  ) {
    return NextResponse.json({ ok: false, error: "Invalid coordinates" }, { status: 400 });
  }

  const key = `${fromLat.toFixed(4)},${fromLng.toFixed(4)}->${toLat.toFixed(4)},${toLng.toFixed(4)}`;
  const cached = serverRouteCache.get(key);
  if (cached) {
    return NextResponse.json({ ok: true, ...cached });
  }

  const url = `https://router.project-osrm.org/route/v1/driving/${fromLng},${fromLat};${toLng},${toLat}?overview=full&geometries=geojson`;

  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    try {
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { "User-Agent": "URSAI-Chennai-DigitalTwin/1.0" },
      });
      clearTimeout(timeout);
      if (!res.ok) continue;

      const data = (await res.json()) as {
        routes?: Array<{
          distance: number;
          duration: number;
          geometry?: { coordinates?: Array<[number, number]> };
        }>;
      };

      const osrmRoute = data.routes?.[0];
      const coords = osrmRoute?.geometry?.coordinates;
      if (!osrmRoute || !coords || coords.length < 2) continue;

      const waypoints: Coordinates[] = coords.map(([lng, lat]) => ({ lat, lng }));
      const payload = {
        waypoints,
        distanceMeters: Math.round(osrmRoute.distance),
        durationSeconds: Math.max(15, Math.round(osrmRoute.duration)),
      };
      serverRouteCache.set(key, payload);
      return NextResponse.json({ ok: true, ...payload });
    } catch {
      clearTimeout(timeout);
    }
  }

  return NextResponse.json({ ok: false, error: "OSRM unavailable" }, { status: 502 });
}
