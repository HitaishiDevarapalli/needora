import { OUR_CATEGORIES } from './ourCategories';
import type {
  Category,
  FeaturedItem,
  MerchantListing,
  ServiceItem,
  Testimonial,
} from '@/types';

export interface ProductShowcaseItem {
  id: string;
  name: string;
  category: string;
  price: number;
  originalPrice?: number;
  unit: string;
  details: string;
  shopName: string;
  shopCity: string;
  distanceKm: number;
  rating: number;
  image: string;
  inStock: boolean;
}

export interface LocalEventItem {
  id: string;
  title: string;
  category: string;
  date: string;
  venue: string;
  city: string;
  offerTag: string;
  description: string;
  image: string;
  passesLeft: number;
}

export interface ShopCategoryItem {
  id: string;
  name: string;
  slug: string;
  subtitle: string;
  tileBg: string;
  iconBg: string;
  iconColor: string;
  storeCount: string;
}

export interface ProductCategoryItem {
  id: string;
  name: string;
  slug: string;
  tileBg: string;
  iconColor: string;
}

export interface ServiceCategoryItem {
  id: string;
  name: string;
  slug: string;
  tileBg: string;
  iconColor: string;
}

export type LocalReelType = 'Shop' | 'Product' | 'Service';

export interface LocalReelItem {
  id: string;
  type: LocalReelType;
  badgeLabel: string;
  badgeBg: string;
  title: string;
  businessName: string;
  subjectName: string;
  city: string;
  views: string;
  likes: number;
  duration: string;
  thumbnail: string;
  description: string;
}

export interface ServiceExpertItem {
  id: string;
  name: string;
  role: string;
  category: string;
  skills: string[];
  location: string;
  city: string;
  availability: string;
  rating: number;
  jobsCompleted: number;
  startingPrice: string;
  avatar: string;
  phone: string;
  whatsapp: string;
}

const LOOK = { tileBg: 'from-[#F5F8F6] to-[#E3F1EC]', iconColor: '#0B7268' };
export const SHOP_CATEGORIES: ShopCategoryItem[] = OUR_CATEGORIES.map(({ slug, name, text }) => ({ id: `shop-${slug}`, name, slug, subtitle: text, ...LOOK, iconBg: 'bg-[#E3F1EC]', storeCount: 'Near you' }));
export const PRODUCT_CATEGORIES: ProductCategoryItem[] = OUR_CATEGORIES.map(({ slug, name }) => ({ id: `pc-${slug}`, name, slug, ...LOOK }));
export const SERVICE_CATEGORIES: ServiceCategoryItem[] = OUR_CATEGORIES.map(({ slug, name }) => ({ id: `sc-${slug}`, name, slug, ...LOOK }));
export const DISCOVERY_CATEGORIES: Category[] = OUR_CATEGORIES.map(({ slug, name, icon, text }) => ({ id: slug, name, slug, iconName: icon, bgColor: '#E3F1EC', color: '#0B7268', count: 'Near you', description: text }));

export const CATEGORIES: Category[] = DISCOVERY_CATEGORIES;

// Live sections render exclusively from authenticated API/database data (no mock substitution).
export const PRODUCT_SHOWCASE: ProductShowcaseItem[] = [];
export const SERVICE_EXPERTS: ServiceExpertItem[] = [];
export const LOCAL_EVENTS: LocalEventItem[] = [];
export const FEATURED_ITEMS: FeaturedItem[] = [];
export const POPULAR_SERVICES: ServiceItem[] = [];
export const TESTIMONIALS: Testimonial[] = [];
export const VERIFIED_MERCHANT_LISTINGS: MerchantListing[] = [];
export const MARKETPLACE_HIGHLIGHTS: { label: string; value: string }[] = [];

export const STATS = [
  { value: '100% Free', label: 'Customer Enquiries', icon: 'Users' },
  { value: 'Zero Fees', label: 'No Middleman Cut', icon: 'Store' },
  { value: '12+ Sectors', label: 'Local Categories', icon: 'Grid' },
  { value: 'WhatsApp', label: 'Direct Merchant Alerts', icon: 'Star' },
];
