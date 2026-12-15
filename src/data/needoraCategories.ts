export interface NeedoraCategoryItem {
  name: string;
  href: string;
}

export const NEEDORA_CATEGORIES: NeedoraCategoryItem[] = [
  { name: 'Retail Shops', href: '/shops' },
  { name: 'Pharmacies', href: '/search?category=pharmacy' },
  { name: 'Restaurants', href: '/search?category=restaurants' },
  { name: 'Home Services', href: '/services' },
  { name: 'Education', href: '/search?q=education' },
  { name: 'Healthcare', href: '/search?q=health' },
  { name: 'Real Estate', href: '/search?q=real%20estate' },
  { name: 'Local Services', href: '/services' },
];

export function resolveNeedoraCategory(raw: string): string {
  const exact = NEEDORA_CATEGORIES.find(
    (item) => item.name.toLowerCase() === raw.toLowerCase()
  );
  if (exact) return exact.name;
  if (/pharma|wellness/i.test(raw)) return 'Pharmacies';
  if (/restaurant|food|dining|cafe|bakery/i.test(raw)) return 'Restaurants';
  if (/education|tutor|school|training/i.test(raw)) return 'Education';
  if (/health|clinic|hospital/i.test(raw)) return 'Healthcare';
  if (/real estate|property|housing/i.test(raw)) return 'Real Estate';
  if (/clean|repair|plumb|electrician|appliance|carpenter/i.test(raw)) {
    return 'Home Services';
  }
  if (/salon|beauty|groom|flower|tailor|pottery|local service/i.test(raw)) {
    return 'Local Services';
  }
  return 'Retail Shops';
}
