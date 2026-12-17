export const MAP_CONFIG = {
  tileUrl:
    process.env.NEXT_PUBLIC_OSM_TILE_URL ||
    'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  tileAttribution:
    '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
  photonBaseUrl: (process.env.PHOTON_BASE_URL || 'https://photon.komoot.io').replace(/\/+$/, ''),
  nominatimBaseUrl: (
    process.env.NOMINATIM_BASE_URL || 'https://nominatim.openstreetmap.org'
  ).replace(/\/+$/, ''),
  osrmBaseUrl: (process.env.OSRM_BASE_URL || 'https://router.project-osrm.org').replace(/\/+$/, ''),
  userAgent:
    process.env.MAP_USER_AGENT || 'NeedoraHyperlocal/2.0 (https://needora-theta.vercel.app; support@needora.in)',
};

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const mapCache = new Map<string, CacheEntry<unknown>>();
const MAX_CACHE_ENTRIES = 400;

export function getCachedMapValue<T>(key: string): T | null {
  const entry = mapCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    mapCache.delete(key);
    return null;
  }
  return entry.value as T;
}

export function setCachedMapValue<T>(key: string, value: T, ttlMs = 15 * 60 * 1000): void {
  if (mapCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = mapCache.keys().next().value;
    if (oldestKey) mapCache.delete(oldestKey);
  }
  mapCache.set(key, { value, expiresAt: Date.now() + ttlMs });
}
