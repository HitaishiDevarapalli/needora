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
  electronics: { iconName: 'Cpu', color: '#0D3076', bgColor: '#EAF3FF' },
  grocery: { iconName: 'ShoppingBag', color: '#0D3076', bgColor: '#EAF3FF' },
  pharmacy: { iconName: 'HeartPulse', color: '#0D3076', bgColor: '#F5F8FC' },
  restaurants: { iconName: 'Utensils', color: '#304E8B', bgColor: '#F5F8FC' },
  fashion: { iconName: 'Shirt', color: '#0D3076', bgColor: '#F5F8FC' },
  'home-decor': { iconName: 'Armchair', color: '#0D3076', bgColor: '#EAF3FF' },
  'ac-repair': { iconName: 'HardHat', color: '#0D3076', bgColor: '#EAF3FF' },
  electricians: { iconName: 'HardHat', color: '#304E8B', bgColor: '#F5F8FC' },
  plumbers: { iconName: 'Truck', color: '#0D3076', bgColor: '#EAF3FF' },
  cleaning: { iconName: 'Flower2', color: '#0D3076', bgColor: '#F5F8FC' },
  'beauty-salon': { iconName: 'Flower2', color: '#304E8B', bgColor: '#F5F8FC' },
  automotive: { iconName: 'Truck', color: '#0D3076', bgColor: '#EAF3FF' },
};
