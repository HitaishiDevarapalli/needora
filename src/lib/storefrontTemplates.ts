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
  layoutVariant: 'editorial' | 'minimal' | 'botanical' | 'heritage' | 'bistro' | 'brass';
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
    id: 'mocha-atelier',
    name: 'Signature Mocha & Gold',
    subtitle: 'Warm espresso accents on soft cream canvas',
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
    layoutVariant: 'editorial',
  },
  {
    id: 'porcelain-minimal',
    name: 'Porcelain Minimalist',
    subtitle: 'Crisp airy white layout with sharp contrast',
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
    layoutVariant: 'minimal',
  },
  {
    id: 'botanical-sage',
    name: 'Botanical Sage Studio',
    subtitle: 'Organic muted greens & warm amber details',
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
    layoutVariant: 'botanical',
  },
  {
    id: 'royal-champagne',
    name: 'Royal Heritage Boutique',
    subtitle: 'Deep maroon accents & burnished gold pills',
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
    layoutVariant: 'heritage',
  },
  {
    id: 'latte-bistro',
    name: 'Warm Bistro & Kitchen',
    subtitle: 'Roasted cocoa tones crafted for food & cafes',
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
    layoutVariant: 'bistro',
  },
  {
    id: 'espresso-luxe',
    name: 'Editorial Brass Luxe',
    subtitle: 'Refined slate-charcoal paired with warm brass',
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
    layoutVariant: 'brass',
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
