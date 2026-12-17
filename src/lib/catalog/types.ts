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
  electronics: { iconName: 'Cpu', color: '#244B38', bgColor: '#DDE8DC' },
  grocery: { iconName: 'ShoppingBag', color: '#244B38', bgColor: '#DDE8DC' },
  pharmacy: { iconName: 'HeartPulse', color: '#244B38', bgColor: '#F3EBDD' },
  restaurants: { iconName: 'Utensils', color: '#8B6830', bgColor: '#FFF9F0' },
  fashion: { iconName: 'Shirt', color: '#244B38', bgColor: '#F3EBDD' },
  'home-decor': { iconName: 'Armchair', color: '#244B38', bgColor: '#DDE8DC' },
  'ac-repair': { iconName: 'HardHat', color: '#244B38', bgColor: '#DDE8DC' },
  electricians: { iconName: 'HardHat', color: '#8B6830', bgColor: '#FFF9F0' },
  plumbers: { iconName: 'Truck', color: '#244B38', bgColor: '#DDE8DC' },
  cleaning: { iconName: 'Flower2', color: '#244B38', bgColor: '#F3EBDD' },
  'beauty-salon': { iconName: 'Flower2', color: '#8B6830', bgColor: '#FFF9F0' },
  automotive: { iconName: 'Truck', color: '#244B38', bgColor: '#DDE8DC' },
};
