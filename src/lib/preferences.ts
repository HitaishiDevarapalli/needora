'use client';

export type SupportedLanguage = 'English' | 'తెలుగు' | 'हिंदी';

export const CITIES_LIST = [
  'Nidamuru, Andhra Pradesh',
  'Tank Bazar, Mumbai',
  'Andheri West, Mumbai',
  'Banjara Hills, Hyderabad',
  'Hitec City, Hyderabad',
  'Indiranagar, Bengaluru',
  'Koramangala, Bengaluru',
  'Connaught Place, New Delhi',
  'Kothrud, Pune',
];

export const POPULAR_CHIPS_BY_CITY: Record<string, string[]> = {
  Mumbai: [
    'AC repair in Andheri',
    'Plumbers in Tank Bazar',
    'Home deep cleaning',
    'Interior designers',
    'Pure veg caterers',
  ],
  Hyderabad: [
    'AC repair in Banjara Hills',
    'Home cleaning Hitec City',
    'Interior designers',
    'Packers & movers',
    'Dentists near me',
  ],
  Bengaluru: [
    'Plumbers in Indiranagar',
    'Salon at home Koramangala',
    '2BHK deep cleaning',
    'Electricians near me',
    'Home tutors',
  ],
  Nidamuru: [
    'Daikin AC Nidamuru',
    'Pharmacy',
    'Restaurants',
    'Home Services',
    'Electronics',
    'Grocery Stores',
  ],
  Delhi: [
    'AC service Connaught Place',
    'Home deep cleaning',
    'Estate agents near me',
    'Packers & movers',
    'Dental clinics',
  ],
  Pune: [
    'Plumbers in Kothrud',
    'Packers & movers Pune',
    'AC repair & service',
    'Furniture showrooms',
    'Salon & spa',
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
  if (lower.includes('nidamuru') || lower.includes('nidamarru') || lower.includes('vijayawada')) return 'Nidamuru';
  if (lower.includes('delhi')) return 'Delhi';
  if (lower.includes('pune')) return 'Pune';
  return 'default';
}

export function getPopularChipsForCity(locationLabel: string): string[] {
  const key = getCityKey(locationLabel);
  return POPULAR_CHIPS_BY_CITY[key] || POPULAR_CHIPS_BY_CITY.default;
}

const CITY_KEY = 'needora_selected_city';
const LANG_KEY = 'needora_selected_language';
export const DEFAULT_CITY = 'Nidamuru, Andhra Pradesh';
export const DEFAULT_LANGUAGE: SupportedLanguage = 'English';

export function getStoredCity(): string {
  if (typeof window === 'undefined') return DEFAULT_CITY;
  const saved = localStorage.getItem(CITY_KEY);
  if (!saved || saved.toLowerCase().includes('vijayawada')) return DEFAULT_CITY;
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
