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
  videoUrl?: string;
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

export interface LiveCategoryRow {
  id: string;
  name: string;
  slug: string;
  icon?: string | null;
  categoryType: 'shop' | 'product' | 'service' | string;
  subcategories?: Array<{ id: string; category_id: string; name: string; slug: string }>;
}

export const CATEGORY_STYLE_BY_SLUG: Record<
  string,
  { iconName: string; color: string; bgColor: string }
> = {
  electronics: { iconName: 'Cpu', color: '#095A54', bgColor: '#E3F1EC' },
  grocery: { iconName: 'ShoppingBag', color: '#095A54', bgColor: '#E3F1EC' },
  pharmacy: { iconName: 'HeartPulse', color: '#095A54', bgColor: '#F5F8F6' },
  restaurants: { iconName: 'Utensils', color: '#304E8B', bgColor: '#F5F8F6' },
  fashion: { iconName: 'Shirt', color: '#095A54', bgColor: '#F5F8F6' },
  'home-decor': { iconName: 'Armchair', color: '#095A54', bgColor: '#E3F1EC' },
  'ac-repair': { iconName: 'HardHat', color: '#095A54', bgColor: '#E3F1EC' },
  electricians: { iconName: 'HardHat', color: '#304E8B', bgColor: '#F5F8F6' },
  plumbers: { iconName: 'Truck', color: '#095A54', bgColor: '#E3F1EC' },
  cleaning: { iconName: 'Flower2', color: '#095A54', bgColor: '#F5F8F6' },
  'beauty-salon': { iconName: 'Flower2', color: '#304E8B', bgColor: '#F5F8F6' },
  automotive: { iconName: 'Truck', color: '#095A54', bgColor: '#E3F1EC' },
};
