export interface StorefrontTemplateOption {
  id: string;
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

/** Every shop page uses the Needora design. The id is kept from when there was a choice of look. */
export const STOREFRONT_THEME: StorefrontTemplateOption = { id: 'modern-minimal', badgeText: 'Needora', ...NEEDORA_STORE_THEME };
