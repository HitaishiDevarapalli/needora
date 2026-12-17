export const NEEDORA_CATEGORIES = [
  { name: 'Retail Shops', href: '/shops' },
  { name: 'Pharmacies', href: '/search?category=pharmacy' },
  { name: 'Restaurants', href: '/search?category=restaurants' },
  { name: 'Home Services', href: '/services' },
  { name: 'Education', href: '/search?q=education' },
  { name: 'Healthcare', href: '/search?q=health' },
  { name: 'Real Estate', href: '/search?q=real%20estate' },
  { name: 'Local Services', href: '/services' },
] as const;

export function needoraReelCategory(value: string): string {
  const exact = NEEDORA_CATEGORIES.find(item => item.name.toLowerCase() === value.toLowerCase());
  if (exact) return exact.name;
  if (/pharma|wellness/i.test(value)) return 'Pharmacies';
  if (/restaurant|food|dining|cafe|bakery/i.test(value)) return 'Restaurants';
  if (/education|tutor|school|training/i.test(value)) return 'Education';
  if (/health|clinic|hospital/i.test(value)) return 'Healthcare';
  if (/real estate|property|housing/i.test(value)) return 'Real Estate';
  if (/clean|repair|plumb|electrician|appliance|carpenter/i.test(value)) return 'Home Services';
  if (/salon|beauty|groom|flower|tailor|pottery|local service/i.test(value)) return 'Local Services';
  return 'Retail Shops';
}
