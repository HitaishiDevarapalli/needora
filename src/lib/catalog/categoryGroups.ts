import { categoryKey, iconsFor, sameCategory } from './subcategories';

/** One name and icon for categories that the database keeps under several names. */
const GROUPS: Record<string, [name: string, icon: string]> = {
  grocery: ['Daily Needs', 'ShoppingBasket'], restaurants: ['Restaurants', 'Utensils'], fashion: ['Fashion', 'Shirt'], electronics: ['Electronics', 'Tv'],
  pharmacy: ['Pharmacy', 'Pill'], 'home-decor': ['Home and furniture', 'Sofa'], 'mobile-phones': ['Mobiles', 'Smartphone'],
  'beauty-stores': ['Beauty products', 'Sparkles'], 'beauty-spa': ['Beauty Parlour', 'Scissors'], 'flexi-printing': ['Flexi Printing', 'Printer'], hospitals: ['Hospitals', 'Stethoscope'], dentists: ['Dentists', 'Smile'],
  education: ['Education', 'GraduationCap'], hotels: ['Hotels and PG', 'Hotel'], 'pet-shops': ['Pet shops', 'Dog'], astrology: ['Astrology', 'Moon'],
  'home-services': ['Home services', 'House'], 'ac-repair': ['AC and appliance repair', 'AirVent'], electricians: ['Electricians', 'Zap'], plumbers: ['Plumbers', 'Droplets'],
  cleaning: ['Cleaning', 'SprayCan'], automotive: ['Car and bike care', 'Car'], 'real-estate': ['Real estate', 'Building2'], contractors: ['Contractors', 'BrickWall'],
  'painters-waterproofing': ['Painting, woodwork and pests', 'PaintRoller'], 'packers-movers': ['Packers and movers', 'Truck'], 'wedding-planning': ['Events and weddings', 'PartyPopper'],
  loans: ['Finance and advice', 'Landmark'], gym: ['Gym and fitness', 'Dumbbell'], 'solar-inverter-services': ['Solar and CCTV', 'Sun'],
};

/** Footwear is a type inside Fashion, so it is not a second tab. */
export const groupKey = (category: string) => { const key = categoryKey(category); return key === 'footwear' ? 'fashion' : key; };

/** Icons that suit a category or subcategory name, the best one first. */
export function suggestIcons(name: string, category = '') {
  if (name.trim().length < 2) return iconsFor('', category);
  const own = category ? undefined : GROUPS[groupKey(name)]?.[1];
  return [...new Set([...(own ? [own] : []), ...iconsFor(name, category)])].slice(0, 14);
}

/** The icon customers see for a category: the admin's choice, or the one that suits its name. */
export const categoryIcon = (name: string, icon?: string | null) => (icon && icon !== 'Store' ? icon : suggestIcons(name)[0] || 'Store');

export interface CategoryGroup { key: string; name: string; icon: string; /** The database name that stands for the group. */ value: string; count: number }

/** Does something listed under `listed` belong in the category a customer chose? */
export function inCategory(chosen: string, listed: unknown) {
  const want = chosen.trim().toLowerCase();
  const has = String(listed || '').trim().toLowerCase();
  return !want || has === want || has.includes(want) || (has !== '' && want.includes(has)) || sameCategory(want, has);
}

/** Categories joined by meaning, the ones with listings first. */
export function groupCategories(categories: Record<string, any>[], listings: Record<string, any>[]): CategoryGroup[] {
  const groups = new Map<string, CategoryGroup>();
  const settled = new Set<string>();
  for (const { name, slug, icon: own, ownIcon } of categories) {
    const key = groupKey(name);
    const group = groups.get(key);
    const settle = (group: CategoryGroup) => { if (ownIcon && (slug === key || !settled.has(key))) { group.icon = own; settled.add(key); } };
    if (group) { if (slug === key) group.value = name; settle(group); continue; }
    const [label, icon] = GROUPS[key] || [name.charAt(0).toUpperCase() + name.slice(1), 'Store'];
    const fresh = { key, name: label, icon, value: name, count: 0 };
    settle(fresh);
    groups.set(key, fresh);
  }
  return [...groups.values()]
    .map((group) => ({ ...group, count: listings.filter((row) => inCategory(group.value, row.category)).length }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}
