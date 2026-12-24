import type { BuildingKind } from './three/neighbourhoodKit';

export interface HomeCategory {
  kind: BuildingKind;
  name: string;
  short: string;
  detail: string;
  href: string;
  /** Ground colour for the card: each category keeps its own. */
  ground: string;
  words: RegExp;
}

export const HOME_CATEGORIES: HomeCategory[] = [
  { kind: 'food', name: 'Restaurants and Food', short: 'Food', detail: 'Biryani, tiffins, bakeries, sweets', href: '/categories/restaurants', ground: '#FBE3C8', words: /restaur|food|biryani|tiffin|bak|sweet|hotel meal|cafe|coffee|thali|dining|cater/ },
  { kind: 'electronics', name: 'Electronics', short: 'Electronics', detail: 'ACs, phones, laptops, televisions', href: '/categories/electronics', ground: '#CFE9EC', words: /electronic|phone|mobile|laptop|computer|\btv\b|television|fridge|charger|camera|appliance/ },
  { kind: 'realestate', name: 'Real Estate', short: 'Real estate', detail: 'Flats, plots, rentals, PG', href: '/categories/real-estate', ground: '#F9DCD3', words: /real estate|flat|plot|rent|house for|apartment|\bpg\b|hostel|land/ },
  { kind: 'health', name: 'Healthcare', short: 'Health', detail: 'Clinics, dentists, pharmacies, labs', href: '/categories/hospitals', ground: '#D5F0E3', words: /health|clinic|doctor|dentist|dental|pharmac|medic|hospital|lab\b/ },
  { kind: 'education', name: 'Education', short: 'Education', detail: 'Schools, tuition, coaching, training', href: '/categories/education', ground: '#F4E7C9', words: /educat|school|tuition|coach|college|course|class|training/ },
  { kind: 'auto', name: 'Automobile', short: 'Auto', detail: 'Garages, tyres, showrooms, washes', href: '/categories/auto-mechanics', ground: '#F8D9D1', words: /auto(?!m)|automob|\bcar\b|bike|garage|mechanic|tyre|puncture|driving/ },
  { kind: 'home', name: 'Home Services', short: 'Home services', detail: 'Electricians, plumbers, AC repair, cleaning', href: '/categories/home-services', ground: '#DDEBD0', words: /plumb|electrician|\bac\b|repair|clean|carpent|paint|pest|home serv|technician/ },
  { kind: 'beauty', name: 'Beauty and Wellness', short: 'Beauty', detail: 'Salons, spas, gyms, bridal makeup', href: '/categories/beauty-spa', ground: '#FADCD9', words: /salon|beauty|spa\b|gym|yoga|makeup|hair|wellness|fitness/ },
  { kind: 'shopping', name: 'Shopping', short: 'Shopping', detail: 'Clothing, jewellery, footwear, gifts', href: '/categories/fashion', ground: '#EBD8E4', words: /shopping|cloth|saree|fashion|jewel|footwear|shoe|gift|boutique|dress/ },
  { kind: 'professional', name: 'Professional Services', short: 'Professionals', detail: 'Accountants, lawyers, designers, consultants', href: '/categories/professional-services', ground: '#D3E3E4', words: /account|lawyer|advocate|design(?!er wear)|consult|tax|gst|loan|insurance|professional/ },
  { kind: 'construction', name: 'Construction', short: 'Construction', detail: 'Contractors, cement, tiles, interiors', href: '/categories/contractors', ground: '#F6E3B6', words: /construct|contractor|cement|tile|brick|builder|interior|sand|steel/ },
  { kind: 'travel', name: 'Travel', short: 'Travel', detail: 'Buses, cabs, tours, stays', href: '/categories/travel', ground: '#D0EBE6', words: /travel|bus\b|cab\b|taxi|tour|trip|packers|movers|hotel/ },
  { kind: 'local', name: 'Local Businesses', short: 'Local shops', detail: 'Kirana, vegetables, stationery, tailors', href: '/shops', ground: '#D9EFDD', words: /grocer|kirana|vegetable|fruit|milk|stationer|tailor|local|shop|store|flower/ },
];

export const categoryArt = (kind: BuildingKind) => `/images/categories/${kind}.webp`;

export function matchCategory(text: string): HomeCategory | null {
  const value = text.trim().toLowerCase();
  if (value.length < 2) return null;
  return (
    HOME_CATEGORIES.find((c) => c.name.toLowerCase().startsWith(value) || c.short.toLowerCase().startsWith(value)) ||
    HOME_CATEGORIES.find((c) => c.words.test(value)) ||
    null
  );
}
