export interface GeoCoordsLike {
  lat: number;
  lng: number;
  updatedAtMs: number;
}

export function buildGoogleMapsUrl(lat: number, lng: number): string {
  const safeLat = Math.max(-90, Math.min(90, lat)).toFixed(6);
  const safeLng = Math.max(-180, Math.min(180, lng)).toFixed(6);
  return `https://www.google.com/maps?q=${safeLat},${safeLng}`;
}

export function haversineMeters(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const R = 6_371_000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function shouldPersistLocation(
  prev: GeoCoordsLike | null,
  nextLat: number,
  nextLng: number,
  nowMs: number,
  minIntervalMs = 45_000,
  minDistanceMeters = 25,
): boolean {
  if (!Number.isFinite(nextLat) || !Number.isFinite(nextLng)) return false;
  if (!prev) return true;
  if (nowMs - prev.updatedAtMs >= minIntervalMs) return true;
  return haversineMeters(prev, { lat: nextLat, lng: nextLng }) >= minDistanceMeters;
}
