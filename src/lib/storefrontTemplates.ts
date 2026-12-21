export interface StorefrontTemplateOption {
  id: string;
  name: string;
  subtitle: string;
  badgeText: string;
  surfaceBg: string;
  cardBg: string;
  bannerBg: string;
  borderColor: string;
  accentColor: string;
  accentText: string;
  badgeBg: string;
  badgeTextColor: string;
  textPrimary: string;
  textMuted: string;
  pillBg: string;
  layoutVariant: 'modern-minimal' | 'luxury' | 'elegant' | 'modern-retail' | 'warm-minimal' | 'bold-contemporary' | 'professional-services' | 'creative';
}

export interface BuilderProductItem {
  name: string;
  price: string;
  image?: string;
}

export interface PublishedAiStorefront {
  id: string;
  retailerId?: string;
  slug?: string;
  shopName: string;
  description: string;
  websiteUrl?: string;
  logoUrl?: string | null;
  templateId: string;
  city?: string;
  category?: string;
  products: BuilderProductItem[];
  publishedAt: string;
  localOnly?: boolean;
}

export const STOREFRONT_TEMPLATES: StorefrontTemplateOption[] = [
  {
    id: 'modern-minimal',
    name: 'Modern Minimal',
    subtitle: 'White, ivory and mocha editorial storefront',
    badgeText: 'Signature',
    surfaceBg: '#FAF4E8',
    cardBg: '#FFFFFF',
    bannerBg: '#F4E7CC',
    borderColor: 'rgba(88, 70, 50, 0.22)',
    accentColor: '#584632',
    accentText: '#FCF7EC',
    badgeBg: '#F4D9A0',
    badgeTextColor: '#473014',
    textPrimary: '#2F2116',
    textMuted: '#6E5A47',
    pillBg: '#EFE2C8',
    layoutVariant: 'modern-minimal',
  },
  {
    id: 'luxury',
    name: 'Luxury',
    subtitle: 'Premium elegant storefront with refined hierarchy',
    badgeText: 'Minimal',
    surfaceBg: '#FFFFFF',
    cardBg: '#FAF9F6',
    bannerBg: '#F3EFE7',
    borderColor: 'rgba(35, 28, 22, 0.16)',
    accentColor: '#231C16',
    accentText: '#FFFFFF',
    badgeBg: '#E7DEC8',
    badgeTextColor: '#231C16',
    textPrimary: '#1A1613',
    textMuted: '#6B6258',
    pillBg: '#F2ECE1',
    layoutVariant: 'luxury',
  },
  {
    id: 'elegant',
    name: 'Elegant',
    subtitle: 'Soft ivory and neutral lifestyle storefront',
    badgeText: 'Botanical',
    surfaceBg: '#F5F7F2',
    cardBg: '#FFFFFF',
    bannerBg: '#E6EEE0',
    borderColor: 'rgba(54, 73, 48, 0.2)',
    accentColor: '#364930',
    accentText: '#FAFDF7',
    badgeBg: '#D8E3CA',
    badgeTextColor: '#273623',
    textPrimary: '#232F20',
    textMuted: '#5C6B57',
    pillBg: '#EBF0E4',
    layoutVariant: 'elegant',
  },
  {
    id: 'modern-retail',
    name: 'Modern Retail',
    subtitle: 'Product-focused storefront with compact catalog cards',
    badgeText: 'Heritage',
    surfaceBg: '#FDF9F0',
    cardBg: '#FFFFFF',
    bannerBg: '#F5E5D0',
    borderColor: 'rgba(92, 38, 43, 0.2)',
    accentColor: '#5C262B',
    accentText: '#FFF9F0',
    badgeBg: '#EAD09B',
    badgeTextColor: '#4A1F23',
    textPrimary: '#36181B',
    textMuted: '#785457',
    pillBg: '#F3E5D8',
    layoutVariant: 'modern-retail',
  },
  {
    id: 'warm-minimal',
    name: 'Warm Minimal',
    subtitle: 'Clean warm-neutral design for local businesses',
    badgeText: 'Bistro',
    surfaceBg: '#FBF4EA',
    cardBg: '#FFFDF9',
    bannerBg: '#F5E3C8',
    borderColor: 'rgba(122, 66, 29, 0.2)',
    accentColor: '#7A421D',
    accentText: '#FFFDF8',
    badgeBg: '#F4D4A2',
    badgeTextColor: '#4B2810',
    textPrimary: '#382214',
    textMuted: '#7B5E49',
    pillBg: '#F2DFC6',
    layoutVariant: 'warm-minimal',
  },
  {
    id: 'bold-contemporary',
    name: 'Bold Contemporary',
    subtitle: 'Modern typography and an asymmetric layout',
    badgeText: 'Editorial',
    surfaceBg: '#F7F5F1',
    cardBg: '#FFFFFF',
    bannerBg: '#ECE6DA',
    borderColor: 'rgba(58, 50, 41, 0.18)',
    accentColor: '#3A3229',
    accentText: '#FAF7F0',
    badgeBg: '#DFC9A6',
    badgeTextColor: '#2D261F',
    textPrimary: '#221D17',
    textMuted: '#6A6156',
    pillBg: '#EAE3D7',
    layoutVariant: 'bold-contemporary',
  },
  {
    id: 'professional-services',
    name: 'Professional Services',
    subtitle: 'Service-oriented layout with clear expertise areas',
    badgeText: 'Services',
    surfaceBg: '#F5F0EA',
    cardBg: '#FFFFFF',
    bannerBg: '#E9DED3',
    borderColor: '#EEE9E3',
    accentColor: '#514237',
    accentText: '#FFFFFF',
    badgeBg: '#E9DED3',
    badgeTextColor: '#514237',
    textPrimary: '#292929',
    textMuted: '#77716B',
    pillBg: '#F5F0EA',
    layoutVariant: 'professional-services',
  },
  {
    id: 'creative',
    name: 'Creative',
    subtitle: 'Visually engaging lifestyle storefront',
    badgeText: 'Creative',
    surfaceBg: '#FBF8F4',
    cardBg: '#FFFFFF',
    bannerBg: '#DFD0C2',
    borderColor: '#EEE9E3',
    accentColor: '#514237',
    accentText: '#FFFFFF',
    badgeBg: '#F5F0EA',
    badgeTextColor: '#514237',
    textPrimary: '#292929',
    textMuted: '#77716B',
    pillBg: '#E9DED3',
    layoutVariant: 'creative',
  },
];

export function getStorefrontTemplate(templateId?: string | null): StorefrontTemplateOption {
  return (
    STOREFRONT_TEMPLATES.find((tpl) => tpl.id === templateId) || STOREFRONT_TEMPLATES[0]
  );
}

const LOCAL_PUBLISHED_KEY = 'needora_published_ai_storefronts_v1';

export function getLocalPublishedStorefronts(): PublishedAiStorefront[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LOCAL_PUBLISHED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalPublishedStorefront(
  entry: PublishedAiStorefront
): PublishedAiStorefront[] {
  const existing = getLocalPublishedStorefronts();
  const key = entry.retailerId || entry.id;
  const filtered = existing.filter(
    (item) => (item.retailerId || item.id) !== key && item.shopName.toLowerCase() !== entry.shopName.toLowerCase()
  );
  const next = [entry, ...filtered].slice(0, 12);
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(LOCAL_PUBLISHED_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event('needora_storefront_published'));
    } catch {
      // Ignore storage quota issues
    }
  }
  return next;
}

export function mergePublishedStorefronts(
  remote: PublishedAiStorefront[],
  local: PublishedAiStorefront[]
): PublishedAiStorefront[] {
  const seen = new Set<string>();
  const merged: PublishedAiStorefront[] = [];
  for (const item of [...remote, ...local]) {
    const key = (item.retailerId || item.id || item.shopName).toLowerCase();
    if (!item.shopName?.trim() || seen.has(key)) continue;
    seen.add(key);
    merged.push(item);
  }
  return merged;
}
