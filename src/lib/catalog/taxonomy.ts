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

export const SHOP_CATEGORIES: ShopCategoryItem[] = [
  {
    id: 'shop-grocery',
    name: 'Grocery Stores',
    slug: 'grocery-stores',
    subtitle: 'Fresh produce & marts',
    tileBg: 'from-[#F5F8F6] to-[#E3F1EC]',
    iconBg: 'bg-[#E3F1EC]',
    iconColor: '#0B7268',
    storeCount: 'Local Grocers',
  },
  {
    id: 'shop-pharmacy',
    name: 'Pharmacies',
    slug: 'pharmacies',
    subtitle: 'Medicines & health care',
    tileBg: 'from-[#F5F8F6] to-[#F0FDFA]',
    iconBg: 'bg-[#F0FDFA]',
    iconColor: '#1FB592',
    storeCount: 'Wellness Stores',
  },
  {
    id: 'shop-restaurants',
    name: 'Restaurants',
    slug: 'restaurants',
    subtitle: 'Local dining & cafes',
    tileBg: 'from-[#F5F8F6] to-[#E3F1EC]',
    iconBg: 'bg-[#E3F1EC]',
    iconColor: '#095A54',
    storeCount: 'Dining & Cafes',
  },
  {
    id: 'shop-electronics',
    name: 'Electronics',
    slug: 'electronics',
    subtitle: 'Gadgets & appliances',
    tileBg: 'from-[#F5F8F6] to-[#E3F1EC]',
    iconBg: 'bg-[#E3F1EC]',
    iconColor: '#0B7268',
    storeCount: 'Authorized Dealers',
  },
  {
    id: 'shop-fashion',
    name: 'Fashion',
    slug: 'fashion',
    subtitle: 'Boutiques & apparel',
    tileBg: 'from-[#F5F8F6] to-[#E3F1EC]',
    iconBg: 'bg-[#E3F1EC]',
    iconColor: '#095A54',
    storeCount: 'Local Boutiques',
  },
  {
    id: 'shop-home-decor',
    name: 'Home Decor',
    slug: 'home-decor',
    subtitle: 'Furniture & lighting',
    tileBg: 'from-[#F5F8F6] to-[#F0FDFA]',
    iconBg: 'bg-[#F0FDFA]',
    iconColor: '#1FB592',
    storeCount: 'Design Studios',
  },
  {
    id: 'shop-beauty',
    name: 'Beauty Stores',
    slug: 'beauty-stores',
    subtitle: 'Skincare & cosmetics',
    tileBg: 'from-[#F5F8F6] to-[#E3F1EC]',
    iconBg: 'bg-[#E3F1EC]',
    iconColor: '#0B7268',
    storeCount: 'Beauty Counters',
  },
  {
    id: 'shop-education',
    name: 'Education',
    slug: 'education',
    subtitle: 'Books & learning hubs',
    tileBg: 'from-[#F5F8F6] to-[#F0FDFA]',
    iconBg: 'bg-[#F0FDFA]',
    iconColor: '#1FB592',
    storeCount: 'Coaching & Books',
  },
];

export const PRODUCT_CATEGORIES: ProductCategoryItem[] = [
  { id: 'pc-electronics', name: 'Electronics', slug: 'electronics', tileBg: 'bg-[#E3F1EC]', iconColor: '#0B7268' },
  { id: 'pc-mobiles', name: 'Mobile Phones', slug: 'mobile-phones', tileBg: 'bg-[#E3F1EC]', iconColor: '#095A54' },
  { id: 'pc-fashion', name: 'Fashion', slug: 'fashion', tileBg: 'bg-[#E3F1EC]', iconColor: '#0B7268' },
  { id: 'pc-footwear', name: 'Footwear', slug: 'footwear', tileBg: 'bg-[#F0FDFA]', iconColor: '#1FB592' },
  { id: 'pc-appliances', name: 'Home Appliances', slug: 'home-appliances', tileBg: 'bg-[#E3F1EC]', iconColor: '#095A54' },
  { id: 'pc-grocery', name: 'Grocery Products', slug: 'grocery-products', tileBg: 'bg-[#F0FDFA]', iconColor: '#1FB592' },
  { id: 'pc-beauty', name: 'Beauty Products', slug: 'beauty-products', tileBg: 'bg-[#E3F1EC]', iconColor: '#0B7268' },
  { id: 'pc-health', name: 'Healthcare Products', slug: 'healthcare-products', tileBg: 'bg-[#F0FDFA]', iconColor: '#1FB592' },
];

export const SERVICE_CATEGORIES: ServiceCategoryItem[] = [
  { id: 'sc-repairs', name: 'Home Repairs', slug: 'home-repairs', tileBg: 'bg-[#E3F1EC]', iconColor: '#0B7268' },
  { id: 'sc-electrician', name: 'Electricians', slug: 'electricians', tileBg: 'bg-[#E3F1EC]', iconColor: '#095A54' },
  { id: 'sc-plumbers', name: 'Plumbers', slug: 'plumbers', tileBg: 'bg-[#F0FDFA]', iconColor: '#1FB592' },
  { id: 'sc-ac', name: 'AC Services', slug: 'ac-services', tileBg: 'bg-[#E3F1EC]', iconColor: '#0B7268' },
  { id: 'sc-cleaning', name: 'Cleaning', slug: 'cleaning', tileBg: 'bg-[#F0FDFA]', iconColor: '#1FB592' },
  { id: 'sc-beauty', name: 'Beauty Services', slug: 'beauty-services', tileBg: 'bg-[#E3F1EC]', iconColor: '#095A54' },
  { id: 'sc-healthcare', name: 'Healthcare Services', slug: 'healthcare-services', tileBg: 'bg-[#F0FDFA]', iconColor: '#1FB592' },
  { id: 'sc-professional', name: 'Professional Services', slug: 'professional-services', tileBg: 'bg-[#E3F1EC]', iconColor: '#0B7268' },
];

export const DISCOVERY_CATEGORIES: Category[] = [
  {
    id: 'home-decor',
    name: 'Home Decor',
    slug: 'home-decor',
    iconName: 'Armchair',
    bgColor: '#E3F1EC',
    color: '#0B7268',
    count: 'Local Studios',
    description: 'Room furniture, designer furnishings, lamps, modular kitchens & interior specialists.',
    subcategories: [
      { id: 'hd-1', name: 'Room Furniture', slug: 'room-furniture', itemCount: 'Showrooms', description: 'Solid wood furniture, ergonomic desks, and living room seating.' },
      { id: 'hd-2', name: 'Furnishing', slug: 'furnishing', itemCount: 'Outlets', description: 'Curtains, cotton bedding, cushions, rugs, and custom blinds.' },
      { id: 'hd-3', name: 'Lamps & Lights', slug: 'lamps-lights', itemCount: 'Studios', description: 'Architectural ambient LEDs, pendant lights, and fixtures.' },
      { id: 'hd-4', name: 'Kitchen & Dining', slug: 'kitchen-dining', itemCount: 'Stores', description: 'Modular kitchens, dining sets, cookware, and appliances.' },
      { id: 'hd-5', name: 'Interior Designers', slug: 'interior-designers', itemCount: 'Specialists', description: 'Turnkey home interiors, renovation, and modular planning.' },
    ],
  },
  {
    id: 'real-estate',
    name: 'Real Estate',
    slug: 'real-estate',
    iconName: 'Building',
    bgColor: '#E3F1EC',
    color: '#095A54',
    count: 'Property Advisors',
    description: 'Trusted estate advisors for commercial spaces, residential flats, and rental leases.',
    subcategories: [
      { id: 're-1', name: 'Estate Agents For Land', slug: 'estate-agents-for-land', itemCount: 'Advisors', description: 'Verified land parcels and approved local layouts.' },
      { id: 're-2', name: 'Commercial Spaces & Offices', slug: 'commercial-spaces', itemCount: 'Agencies', description: 'Co-working spaces, retail leases, and office spaces.' },
      { id: 're-3', name: 'Residential Flats & Villas', slug: 'residential-flats', itemCount: 'Brokers', description: 'Community apartments and independent homes.' },
    ],
  },
  {
    id: 'restaurants',
    name: 'Restaurants',
    slug: 'restaurants',
    iconName: 'Utensils',
    bgColor: '#F0FDFA',
    color: '#1FB592',
    count: 'Dining & Cafes',
    description: 'Regional thalis, biryanis, sweet houses, cafes, and neighbourhood bakeries.',
    subcategories: [
      { id: 'rst-1', name: 'Regional Thalis & Meals', slug: 'pure-veg-thali', itemCount: 'Outlets', description: 'Authentic South Indian and regional dining.' },
      { id: 'rst-2', name: 'Biryani & Grill', slug: 'dum-biryani', itemCount: 'Kitchens', description: 'Signature biryani houses and grill kitchens.' },
      { id: 'rst-3', name: 'Sweets & Bakeries', slug: 'sweets-confectioneries', itemCount: 'Sweet Marts', description: 'Fresh traditional sweets, pastries, and artisan coffee.' },
    ],
  },
  {
    id: 'hotels',
    name: 'Hotels',
    slug: 'hotels',
    iconName: 'Hotel',
    bgColor: '#E3F1EC',
    color: '#0B7268',
    count: 'Stays & Suites',
    description: 'Business stays, boutique hotels, and serviced suites near transit hubs.',
  },
  {
    id: 'beauty-spa',
    name: 'Beauty & Spa',
    slug: 'beauty-spa',
    iconName: 'Flower2',
    bgColor: '#E3F1EC',
    color: '#095A54',
    count: 'Salons & Wellness',
    description: 'Hair salons, wellness spas, bridal studios, and skincare specialists.',
  },
  {
    id: 'contractors',
    name: 'Contractors',
    slug: 'contractors',
    iconName: 'HardHat',
    bgColor: '#F0FDFA',
    color: '#1FB592',
    count: 'Verified Vendors',
    description: 'Civil contractors, licensed electricians, plumbing pros, and waterproofing.',
  },
  {
    id: 'packers-movers',
    name: 'Packers & Movers',
    slug: 'packers-movers',
    iconName: 'Truck',
    bgColor: '#E3F1EC',
    color: '#0B7268',
    count: 'Relocation Pros',
    description: 'Household shifting, office relocation, and insured local transport.',
  },
  {
    id: 'hospitals',
    name: 'Health & Clinics',
    slug: 'hospitals',
    iconName: 'HeartPulse',
    bgColor: '#F0FDFA',
    color: '#1FB592',
    count: 'Care Centers',
    description: 'Clinics, pharmacies, diagnostic labs, and local care facilities.',
  },
  {
    id: 'dentists',
    name: 'Dentists',
    slug: 'dentists',
    iconName: 'Smile',
    bgColor: '#E3F1EC',
    color: '#095A54',
    count: 'Dental Clinics',
    description: 'Dental care, orthodontics, and preventive checkups.',
  },
  {
    id: 'wedding-planning',
    name: 'Event & Wedding',
    slug: 'wedding-planning',
    iconName: 'Users',
    bgColor: '#E3F1EC',
    color: '#0B7268',
    count: 'Event Studios',
    description: 'Venues, stage decor, catering, and photography teams.',
  },
  {
    id: 'education',
    name: 'Education',
    slug: 'education',
    iconName: 'GraduationCap',
    bgColor: '#F0FDFA',
    color: '#1FB592',
    count: 'Learning Hubs',
    description: 'Local tutors, coaching institutes, and skill academies.',
  },
  {
    id: 'loans',
    name: 'Finance & Advisory',
    slug: 'loans',
    iconName: 'Wallet',
    bgColor: '#E3F1EC',
    color: '#095A54',
    count: 'Local Advisors',
    description: 'Tax consultants, business registration, and financial advisors.',
  },
];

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
