import { GraduationCap, Printer, Scissors, ShoppingBasket, Stethoscope, Store, Tv, Utensils, type LucideIcon } from 'lucide-react';

export type CategoryKind = 'daily' | 'food' | 'health' | 'printing' | 'education' | 'electronics' | 'beauty' | 'local';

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
  { kind: 'daily', icon: ShoppingBasket, name: 'Daily Needs', short: 'Daily needs', detail: 'Kirana, vegetables, fruits, milk', href: '/categories/daily-needs', words: /grocer|kirana|daily|vegetable|fruit|milk|curd|rice\b|\bdal\b|spice|super ?market|provision/ },
  { kind: 'food', icon: Utensils, name: 'Restaurants', short: 'Restaurants', detail: 'Biryani, tiffins, bakeries, sweets', href: '/categories/restaurants', words: /restaur|food|biryani|tiffin|bak|sweet|hotel meal|cafe|coffee|thali|dining|cater|cake/ },
  { kind: 'health', icon: Stethoscope, name: 'Hospitals', short: 'Hospitals', detail: 'Hospitals, clinics, doctors, dentists', href: '/categories/hospitals', words: /health|clinic|doctor|dentist|dental|medic|hospital|lab\b|scan/ },
  { kind: 'printing', icon: Printer, name: 'Flexi Printing', short: 'Flexi printing', detail: 'Banners, boards, posters, cards', href: '/categories/flexi-printing', words: /flex|print|banner|poster|hoarding|visiting card|sticker|xerox|pamphlet/ },
  { kind: 'education', icon: GraduationCap, name: 'Education', short: 'Education', detail: 'Schools, tuition, coaching, training', href: '/categories/education', words: /educat|school|tuition|coach|college|course|class|training/ },
  { kind: 'electronics', icon: Tv, name: 'Electronics', short: 'Electronics', detail: 'ACs, phones, laptops, televisions', href: '/categories/electronics', words: /electronic|phone|mobile|laptop|computer|\btv\b|television|fridge|charger|camera|applianc|\bac\b/ },
  { kind: 'beauty', icon: Scissors, name: 'Beauty Parlour', short: 'Beauty parlour', detail: 'Haircuts, facials, bridal makeup', href: '/categories/beauty-parlour', words: /beaut|salon|saloon|parlou?r|spa\b|hair|makeup|facial|mehndi|bridal/ },
];
/** For a shop that fits none of them. */
export const LOCAL_ICON = Store;

export function matchCategory(text: string): HomeCategory | null {
  const value = text.trim().toLowerCase();
  if (value.length < 2) return null;
  return (
    HOME_CATEGORIES.find((c) => c.name.toLowerCase().startsWith(value) || c.short.toLowerCase().startsWith(value)) ||
    HOME_CATEGORIES.find((c) => c.words.test(value)) ||
    null
  );
}
