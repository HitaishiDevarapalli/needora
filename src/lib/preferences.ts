'use client';

export type SupportedLanguage = 'English' | 'తెలుగు' | 'हिंदी';

export interface CustomerLocationState {
  formattedAddress: string;
  streetAddress?: string;
  locality: string;
  city: string;
  state: string;
  country: string;
  postalCode: string;
  latitude: number | null;
  longitude: number | null;
  accuracyMeters?: number;
  source: 'gps' | 'places' | 'manual' | 'saved';
  updatedAt: string;
}

export const CITIES_LIST = [
  'Vijayawada, Andhra Pradesh',
  'Hyderabad, Telangana',
  'Guntur, Andhra Pradesh',
  'Visakhapatnam, Andhra Pradesh',
  'Warangal, Telangana',
  'Tirupati, Andhra Pradesh',
  'Bengaluru, Karnataka',
  'Mumbai, Maharashtra',
];

export const POPULAR_CHIPS_BY_CITY: Record<string, string[]> = {
  Hyderabad: [
    'AC repair in Banjara Hills',
    'Home cleaning Hitec City',
    'Electricians nearby',
    'Electronics stores',
    'Pharmacies open now',
  ],
  Vijayawada: [
    'Pharmacy',
    'Restaurants',
    'Home Services',
    'Electronics',
    'Grocery Stores',
  ],
  Bengaluru: [
    'Plumbers in Indiranagar',
    'Salon at home',
    '2BHK deep cleaning',
    'Electricians near me',
    'Home tutors',
  ],
  Mumbai: [
    'AC repair',
    'Plumbers nearby',
    'Home deep cleaning',
    'Interior designers',
    'Grocery stores',
  ],
  default: [
    'AC repair near me',
    'Verified plumbers',
    'Home deep cleaning',
    'Electricians nearby',
    'Grocery stores open now',
  ],
};

export function getCityKey(locationLabel: string): string {
  const lower = locationLabel.toLowerCase();
  if (lower.includes('mumbai')) return 'Mumbai';
  if (lower.includes('hyderabad')) return 'Hyderabad';
  if (lower.includes('bengaluru') || lower.includes('bangalore')) return 'Bengaluru';
  if (lower.includes('vijayawada')) return 'Vijayawada';
  return 'default';
}

export function getPopularChipsForCity(locationLabel: string): string[] {
  const key = getCityKey(locationLabel);
  return POPULAR_CHIPS_BY_CITY[key] || POPULAR_CHIPS_BY_CITY.default;
}

const CITY_KEY = 'needora_selected_city';
const LOCATION_KEY = 'needora_customer_location_v2';
const LANG_KEY = 'needora_selected_language';
export const DEFAULT_CITY = 'Vijayawada, Andhra Pradesh';
export const DEFAULT_LANGUAGE: SupportedLanguage = 'English';

export function getStoredCity(): string {
  if (typeof window === 'undefined') return DEFAULT_CITY;
  const loc = getStoredCustomerLocation();
  if (loc?.city) return loc.state ? `${loc.city}, ${loc.state}` : loc.city;
  return localStorage.getItem(CITY_KEY) || DEFAULT_CITY;
}

export function setStoredCity(city: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(CITY_KEY, city);
  window.dispatchEvent(new CustomEvent('needora_city_change', { detail: city }));
}

export function getStoredCustomerLocation(): CustomerLocationState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(LOCATION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CustomerLocationState;
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function persistCustomerLocation(
  loc: CustomerLocationState,
  syncServer = true
): Promise<void> {
  if (typeof window === 'undefined') return;
  localStorage.setItem(LOCATION_KEY, JSON.stringify(loc));
  const label = loc.locality && loc.city && loc.locality !== loc.city
    ? `${loc.locality}, ${loc.city}`
    : loc.city || loc.formattedAddress;
  localStorage.setItem(CITY_KEY, label);
  window.dispatchEvent(new CustomEvent('needora_location_change', { detail: loc }));
  window.dispatchEvent(new CustomEvent('needora_city_change', { detail: label }));

  if (syncServer && loc.latitude !== null && loc.longitude !== null) {
    try {
      await fetch('/api/customer/location', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loc),
      });
    } catch {
      // Guest sessions cleanly stay in browser storage until login
    }
  }
}

export function getStoredLanguage(): SupportedLanguage {
  if (typeof window === 'undefined') return DEFAULT_LANGUAGE;
  const val = localStorage.getItem(LANG_KEY);
  if (val === 'English' || val === 'తెలుగు' || val === 'हिंदी') return val;
  return DEFAULT_LANGUAGE;
}

export function setStoredLanguage(lang: SupportedLanguage): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(LANG_KEY, lang);
  window.dispatchEvent(new CustomEvent('needora_language_change', { detail: lang }));
}
