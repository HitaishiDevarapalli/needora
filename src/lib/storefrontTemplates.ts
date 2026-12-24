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
  surfaceBg: '#F5F8F6',
  cardBg: '#FFFFFF',
  bannerBg: '#E3F1EC',
  borderColor: '#BFD0CB',
  accentColor: '#0B7268',
  accentText: '#FFFFFF',
  badgeBg: '#E3F1EC',
  badgeTextColor: '#095A54',
  textPrimary: '#062B2A',
  textMuted: '#546C68',
  pillBg: '#E3F1EC',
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
