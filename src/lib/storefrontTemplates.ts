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

const NEEDORA_STORE_THEME = {
  surfaceBg: '#F5F8FC',
  cardBg: '#FFFFFF',
  bannerBg: '#EAF3FF',
  borderColor: '#CBD5E1',
  accentColor: '#2563EB',
  accentText: '#FFFFFF',
  badgeBg: '#EAF3FF',
  badgeTextColor: '#1D4ED8',
  textPrimary: '#0B1830',
  textMuted: '#64748B',
  pillBg: '#EAF3FF',
};

export const STOREFRONT_TEMPLATES: StorefrontTemplateOption[] = [
  {
    id: 'modern-minimal',
    name: 'Modern Minimal',
    subtitle: 'A clean editorial storefront',
    badgeText: 'Signature',
    ...NEEDORA_STORE_THEME,
    layoutVariant: 'modern-minimal',
  },
  {
    id: 'luxury',
    name: 'Luxury',
    subtitle: 'Premium elegant storefront with refined hierarchy',
    badgeText: 'Minimal',
    ...NEEDORA_STORE_THEME,
    layoutVariant: 'luxury',
  },
  {
    id: 'elegant',
    name: 'Elegant',
    subtitle: 'An elegant lifestyle storefront',
    badgeText: 'Botanical',
    ...NEEDORA_STORE_THEME,
    layoutVariant: 'elegant',
  },
  {
    id: 'modern-retail',
    name: 'Modern Retail',
    subtitle: 'Product-focused storefront with compact catalog cards',
    badgeText: 'Heritage',
    ...NEEDORA_STORE_THEME,
    layoutVariant: 'modern-retail',
  },
  {
    id: 'warm-minimal',
    name: 'Warm Minimal',
    subtitle: 'A clean, minimal storefront for local businesses',
    badgeText: 'Bistro',
    ...NEEDORA_STORE_THEME,
    layoutVariant: 'warm-minimal',
  },
  {
    id: 'bold-contemporary',
    name: 'Bold Contemporary',
    subtitle: 'Modern typography and an asymmetric layout',
    badgeText: 'Editorial',
    ...NEEDORA_STORE_THEME,
    layoutVariant: 'bold-contemporary',
  },
  {
    id: 'professional-services',
    name: 'Professional Services',
    subtitle: 'Service-oriented layout with clear expertise areas',
    badgeText: 'Services',
    ...NEEDORA_STORE_THEME,
    layoutVariant: 'professional-services',
  },
  {
    id: 'creative',
    name: 'Creative',
    subtitle: 'Visually engaging lifestyle storefront',
    badgeText: 'Creative',
    ...NEEDORA_STORE_THEME,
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
