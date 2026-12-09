'use client';

export type SupportedLanguage = 'English' | 'తెలుగు' | 'हिंदी';

export const CITIES_LIST = [
  'Nidamanuru, Andhra Pradesh',
  'Vijayawada, Andhra Pradesh',
  'Ramavarapadu, Andhra Pradesh',
  'Benz Circle, Vijayawada',
  'Patamata, Vijayawada',
  'Labbipet, Vijayawada',
];

export const POPULAR_CHIPS_BY_CITY: Record<string, string[]> = {
  Nidamanuru: [
    'Daikin AC Nidamanuru',
    'AC service near me',
    'Home Services',
    'Electronics',
    'Pharmacy',
    'Grocery Stores',
  ],
  Vijayawada: [
    'Daikin AC Vijayawada',
    'Home cleaning',
    'Electronics & Appliances',
    'Verified plumbers',
    'Restaurants & Dining',
  ],
  Ramavarapadu: [
    'AC repair Ramavarapadu',
    'Electricians nearby',
    'Pharmacy & Wellness',
    'Grocery stores open now',
    'Home Repairs',
  ],
  default: [
    'Daikin AC Nidamanuru',
    'AC repair near me',
    'Verified plumbers',
    'Home deep cleaning',
    'Electricians nearby',
    'Grocery stores open now',
  ],
};

export function getCityKey(locationLabel: string): string {
  const lower = locationLabel.toLowerCase();
  if (lower.includes('ramavarapadu')) return 'Ramavarapadu';
  if (lower.includes('vijayawada') || lower.includes('benz') || lower.includes('patamata') || lower.includes('labbipet')) {
    return 'Vijayawada';
  }
  if (lower.includes('nidamanuru') || lower.includes('nidamuru') || lower.includes('nidamarru')) {
    return 'Nidamanuru';
  }
  return 'default';
}

export function getPopularChipsForCity(locationLabel: string): string[] {
  const key = getCityKey(locationLabel);
  return POPULAR_CHIPS_BY_CITY[key] || POPULAR_CHIPS_BY_CITY.default;
}

const CITY_KEY = 'needora_selected_city';
const LANG_KEY = 'needora_selected_language';
export const DEFAULT_CITY = 'Nidamanuru, Andhra Pradesh';
export const DEFAULT_LANGUAGE: SupportedLanguage = 'English';

export function getStoredCity(): string {
  if (typeof window === 'undefined') return DEFAULT_CITY;
  const saved = localStorage.getItem(CITY_KEY);
  if (!saved) return DEFAULT_CITY;
  const lower = saved.toLowerCase();
  if (lower.includes('telangana') || lower.includes('hyderabad') || lower.includes('mumbai') || lower.includes('bengaluru')) {
    return DEFAULT_CITY;
  }
  if (lower.includes('nidamuru') && !lower.includes('nidamanuru')) {
    return DEFAULT_CITY;
  }
  return saved;
}

export function setStoredCity(city: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(CITY_KEY, city);
  window.dispatchEvent(new CustomEvent('needora_city_change', { detail: city }));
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
