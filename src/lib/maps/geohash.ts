const BASE32 = '0123456789bcdefghjkmnpqrstuvwxyz';

export function isValidCoordinatePair(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180 &&
    !(lat === 0 && lng === 0)
  );
}

export function isValidGeohash(hash: string): boolean {
  const clean = hash.trim().toLowerCase();
  if (clean.length < 3 || clean.length > 12) return false;
  for (const ch of clean) {
    if (!BASE32.includes(ch)) return false;
  }
  return true;
}

export function encodeGeohash(latitude: number, longitude: number, precision = 7): string {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return '';
  const lat = Math.max(-90, Math.min(90, latitude));
  const lng = Math.max(-180, Math.min(180, longitude));
  const targetLen = Math.max(1, Math.min(12, Math.floor(precision)));

  let latMin = -90;
  let latMax = 90;
  let lonMin = -180;
  let lonMax = 180;
  let isEven = true;
  let bit = 0;
  let ch = 0;
  let geohash = '';

  while (geohash.length < targetLen) {
    if (isEven) {
      const mid = (lonMin + lonMax) / 2;
      if (lng >= mid) {
        ch |= 1 << (4 - bit);
        lonMin = mid;
      } else {
        lonMax = mid;
      }
    } else {
      const mid = (latMin + latMax) / 2;
      if (lat >= mid) {
        ch |= 1 << (4 - bit);
        latMin = mid;
      } else {
        latMax = mid;
      }
    }
    isEven = !isEven;
    if (bit < 4) {
      bit++;
    } else {
      geohash += BASE32[ch];
      bit = 0;
      ch = 0;
    }
  }
  return geohash;
}

export function decodeGeohash(hash: string): {
  latitude: number;
  longitude: number;
  bounds: { minLat: number; maxLat: number; minLng: number; maxLng: number };
} | null {
  const clean = hash.trim().toLowerCase();
  if (!isValidGeohash(clean)) return null;

  let latMin = -90;
  let latMax = 90;
  let lonMin = -180;
  let lonMax = 180;
  let isEven = true;

  for (const c of clean) {
    const idx = BASE32.indexOf(c);
    if (idx === -1) return null;
    for (let bit = 4; bit >= 0; bit--) {
      const mask = 1 << bit;
      if (isEven) {
        const mid = (lonMin + lonMax) / 2;
        if (idx & mask) lonMin = mid;
        else lonMax = mid;
      } else {
        const mid = (latMin + latMax) / 2;
        if (idx & mask) latMin = mid;
        else latMax = mid;
      }
      isEven = !isEven;
    }
  }

  return {
    latitude: Number(((latMin + latMax) / 2).toFixed(6)),
    longitude: Number(((lonMin + lonMax) / 2).toFixed(6)),
    bounds: { minLat: latMin, maxLat: latMax, minLng: lonMin, maxLng: lonMax },
  };
}
