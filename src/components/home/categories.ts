import {
  BriefcaseBusiness, Building2, Bus, Car, GraduationCap, HardHat, Scissors, ShoppingBag, Smartphone, Stethoscope, Store, Utensils, Wrench,
  type LucideIcon,
} from 'lucide-react';

export type CategoryKind =
  | 'food' | 'electronics' | 'realestate' | 'health' | 'education' | 'auto' | 'home'
  | 'beauty' | 'shopping' | 'professional' | 'construction' | 'travel' | 'local';

export interface HomeCategory {
  kind: CategoryKind;
  icon: LucideIcon;
  name: string;
  short: string;
  detail: string;
  href: string;
  words: RegExp;
}

export const HOME_CATEGORIES: HomeCategory[] = [
  { kind: 'food', icon: Utensils, name: 'Restaurants and Food', short: 'Food', detail: 'Biryani, tiffins, bakeries, sweets', href: '/categories/restaurants', words: /restaur|food|biryani|tiffin|bak|sweet|hotel meal|cafe|coffee|thali|dining|cater/ },
  { kind: 'electronics', icon: Smartphone, name: 'Electronics', short: 'Electronics', detail: 'ACs, phones, laptops, televisions', href: '/categories/electronics', words: /electronic|phone|mobile|laptop|computer|\btv\b|television|fridge|charger|camera|appliance/ },
  { kind: 'realestate', icon: Building2, name: 'Real Estate', short: 'Real estate', detail: 'Flats, plots, rentals, PG', href: '/categories/real-estate', words: /real estate|flat|plot|rent|house for|apartment|\bpg\b|hostel|land/ },
  { kind: 'health', icon: Stethoscope, name: 'Healthcare', short: 'Health', detail: 'Clinics, dentists, pharmacies, labs', href: '/categories/hospitals', words: /health|clinic|doctor|dentist|dental|pharmac|medic|hospital|lab\b/ },
  { kind: 'education', icon: GraduationCap, name: 'Education', short: 'Education', detail: 'Schools, tuition, coaching, training', href: '/categories/education', words: /educat|school|tuition|coach|college|course|class|training/ },
  { kind: 'auto', icon: Car, name: 'Automobile', short: 'Auto', detail: 'Garages, tyres, showrooms, washes', href: '/categories/auto-mechanics', words: /auto(?!m)|automob|\bcar\b|bike|garage|mechanic|tyre|puncture|driving/ },
  { kind: 'home', icon: Wrench, name: 'Home Services', short: 'Home services', detail: 'Electricians, plumbers, AC repair, cleaning', href: '/categories/home-services', words: /plumb|electrician|\bac\b|repair|clean|carpent|paint|pest|home serv|technician/ },
  { kind: 'beauty', icon: Scissors, name: 'Beauty and Wellness', short: 'Beauty', detail: 'Salons, spas, gyms, bridal makeup', href: '/categories/beauty-spa', words: /salon|beauty|spa\b|gym|yoga|makeup|hair|wellness|fitness/ },
  { kind: 'shopping', icon: ShoppingBag, name: 'Shopping', short: 'Shopping', detail: 'Clothing, jewellery, footwear, gifts', href: '/categories/fashion', words: /shopping|cloth|saree|fashion|jewel|footwear|shoe|gift|boutique|dress/ },
  { kind: 'professional', icon: BriefcaseBusiness, name: 'Professional Services', short: 'Professionals', detail: 'Accountants, lawyers, designers, consultants', href: '/categories/professional-services', words: /account|lawyer|advocate|design(?!er wear)|consult|tax|gst|loan|insurance|professional/ },
  { kind: 'construction', icon: HardHat, name: 'Construction', short: 'Construction', detail: 'Contractors, cement, tiles, interiors', href: '/categories/contractors', words: /construct|contractor|cement|tile|brick|builder|interior|sand|steel/ },
  { kind: 'travel', icon: Bus, name: 'Travel', short: 'Travel', detail: 'Buses, cabs, tours, stays', href: '/categories/travel', words: /travel|bus\b|cab\b|taxi|tour|trip|packers|movers|hotel/ },
  { kind: 'local', icon: Store, name: 'Local Businesses', short: 'Local shops', detail: 'Kirana, vegetables, stationery, tailors', href: '/shops', words: /grocer|kirana|vegetable|fruit|milk|stationer|tailor|local|shop|store|flower/ },
];

export function matchCategory(text: string): HomeCategory | null {
  const value = text.trim().toLowerCase();
  if (value.length < 2) return null;
  return (
    HOME_CATEGORIES.find((c) => c.name.toLowerCase().startsWith(value) || c.short.toLowerCase().startsWith(value)) ||
    HOME_CATEGORIES.find((c) => c.words.test(value)) ||
    null
  );
}
