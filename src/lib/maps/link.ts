import { isValidCoordinatePair } from './geohash';

const NUMBER = '(-?\\d{1,3}\\.\\d+)';
// The pin (!3d…!4d…) is exact. The @ part is only where the map was centred, so it comes last.
const PATTERNS = [
  new RegExp(`!3d${NUMBER}!4d${NUMBER}`),
  new RegExp(`[?&](?:q|query|ll|destination|daddr)=(?:loc:)?${NUMBER},\\s*${NUMBER}`),
  new RegExp(`/(?:search|place|dir)/${NUMBER},[\\s+]*${NUMBER}`),
  new RegExp(`@${NUMBER},${NUMBER}`),
  new RegExp(`^\\s*${NUMBER}\\s*,\\s*${NUMBER}\\s*$`),
];

/** Reads the position out of a full Google Maps link, or a plain "16.50, 80.64". */
export function parseMapsLink(text: string): { latitude: number; longitude: number } | null {
  let value = text;
  try {
    value = decodeURIComponent(text);
  } catch {
    // Not encoded.
  }
  for (const pattern of PATTERNS) {
    const match = pattern.exec(value);
    if (!match) continue;
    const latitude = Number(match[1]);
    const longitude = Number(match[2]);
    if (isValidCoordinatePair(latitude, longitude)) return { latitude, longitude };
  }
  return null;
}

/** The short links the Google Maps app shares. They have to be opened to learn the position. */
export function isShortMapsLink(text: string): boolean {
  try {
    const url = new URL(text.trim());
    return url.protocol === 'https:' && (url.hostname === 'maps.app.goo.gl' || (url.hostname === 'goo.gl' && url.pathname.startsWith('/maps/')));
  } catch {
    return false;
  }
}

/** Opens the maps app with the way to a place, by its pin when it has one and by its name when it doesn't. */
export const directionsTo = (latitude: unknown, longitude: unknown, name: string) => {
  const pin = [Number(latitude), Number(longitude)];
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(isValidCoordinatePair(pin[0], pin[1]) ? pin.join(',') : name)}`;
};

/** Shows a place on the map. */
export const placeOnMap = (latitude: unknown, longitude: unknown, name: string) => {
  const pin = [Number(latitude), Number(longitude)];
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(latitude && longitude && isValidCoordinatePair(pin[0], pin[1]) ? pin.join(',') : name)}`;
};
