export interface ShopCategoryItem {
  id: string;
  name: string;
  slug: string;
  subtitle: string;
  tileBg: string;
  iconBg: string;
  iconColor: string;
  emoji: string;
  storeCount: string;
}

export interface ProductCategoryItem {
  id: string;
  name: string;
  slug: string;
  tileBg: string;
  iconColor: string;
}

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

export interface ServiceCategoryItem {
  id: string;
  name: string;
  slug: string;
  tileBg: string;
  iconColor: string;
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

export interface NearbyBusinessCard {
  id: string;
  slug: string;
  name: string;
  category: string;
  type: 'Shop' | 'Service';
  rating: number;
  reviewsLabel: string;
  distanceKm: number;
  city: string;
  area: string;
  isOpen: boolean;
  openHours: string;
  image: string;
  phone: string;
  whatsapp: string;
  mapX: number; // percentage on interactive neighborhood map
  mapY: number;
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

export const SHOP_CATEGORIES: ShopCategoryItem[] = [
  {
    id: 'shop-grocery',
    name: 'Grocery Stores',
    slug: 'grocery-stores',
    subtitle: 'Fresh produce & mart',
    tileBg: 'from-[#F1F6FF] to-[#E6F0FF]',
    iconBg: 'bg-blue-100/80',
    iconColor: '#2563EB',
    emoji: '🛍️',
    storeCount: '420+ Shops',
  },
  {
    id: 'shop-pharmacy',
    name: 'Pharmacies',
    slug: 'pharmacies',
    subtitle: '24/7 medicines',
    tileBg: 'from-[#ECFDF5] to-[#DCFCE7]',
    iconBg: 'bg-emerald-100/80',
    iconColor: '#059669',
    emoji: '💊',
    storeCount: '290+ Stores',
  },
  {
    id: 'shop-restaurants',
    name: 'Restaurants',
    slug: 'restaurants',
    subtitle: 'Local dining & cafes',
    tileBg: 'from-[#FFF6EE] to-[#FFEBD8]',
    iconBg: 'bg-orange-100/80',
    iconColor: '#EA580C',
    emoji: '🍽️',
    storeCount: '610+ Spots',
  },
  {
    id: 'shop-electronics',
    name: 'Electronics',
    slug: 'electronics',
    subtitle: 'Gadgets & laptops',
    tileBg: 'from-[#EFF6FF] to-[#E0ECFF]',
    iconBg: 'bg-indigo-100/80',
    iconColor: '#4F46E5',
    emoji: '📱',
    storeCount: '185+ Showrooms',
  },
  {
    id: 'shop-fashion',
    name: 'Fashion',
    slug: 'fashion',
    subtitle: 'Boutiques & ethnic',
    tileBg: 'from-[#FDF2F8] to-[#FCE7F3]',
    iconBg: 'bg-pink-100/80',
    iconColor: '#DB2777',
    emoji: '👗',
    storeCount: '340+ Stores',
  },
  {
    id: 'shop-home-decor',
    name: 'Home Decor',
    slug: 'home-decor',
    subtitle: 'Furniture & lights',
    tileBg: 'from-[#FFF7ED] to-[#FFEDD5]',
    iconBg: 'bg-amber-100/80',
    iconColor: '#D97706',
    emoji: '🛋️',
    storeCount: '160+ Studios',
  },
  {
    id: 'shop-beauty',
    name: 'Beauty Stores',
    slug: 'beauty-stores',
    subtitle: 'Cosmetics & salons',
    tileBg: 'from-[#F5F3FF] to-[#EDE9FE]',
    iconBg: 'bg-violet-100/80',
    iconColor: '#7C3AED',
    emoji: '✨',
    storeCount: '240+ Studios',
  },
  {
    id: 'shop-education',
    name: 'Education',
    slug: 'education',
    subtitle: 'Books & coaching',
    tileBg: 'from-[#F0F9FF] to-[#E0F2FE]',
    iconBg: 'bg-sky-100/80',
    iconColor: '#0284C7',
    emoji: '🎓',
    storeCount: '195+ Centers',
  },
];

export const PRODUCT_CATEGORIES: ProductCategoryItem[] = [
  { id: 'pc-electronics', name: 'Electronics', slug: 'electronics', tileBg: 'bg-blue-50', iconColor: '#2563EB' },
  { id: 'pc-mobiles', name: 'Mobile Phones', slug: 'mobile-phones', tileBg: 'bg-indigo-50', iconColor: '#4F46E5' },
  { id: 'pc-fashion', name: 'Fashion', slug: 'fashion', tileBg: 'bg-pink-50', iconColor: '#DB2777' },
  { id: 'pc-footwear', name: 'Footwear', slug: 'footwear', tileBg: 'bg-amber-50', iconColor: '#D97706' },
  { id: 'pc-appliances', name: 'Home Appliances', slug: 'home-appliances', tileBg: 'bg-orange-50', iconColor: '#EA580C' },
  { id: 'pc-grocery', name: 'Grocery Products', slug: 'grocery-products', tileBg: 'bg-emerald-50', iconColor: '#059669' },
  { id: 'pc-beauty', name: 'Beauty Products', slug: 'beauty-products', tileBg: 'bg-purple-50', iconColor: '#7C3AED' },
  { id: 'pc-health', name: 'Healthcare Products', slug: 'healthcare-products', tileBg: 'bg-teal-50', iconColor: '#0D9488' },
];

export const PRODUCT_SHOWCASE: ProductShowcaseItem[] = [
  {
    id: 'prod-1',
    name: 'Galaxy Neo 5G Smartphone',
    category: 'Mobile Phones',
    price: 24999,
    originalPrice: 28999,
    unit: '128GB • 1 Year Store Warranty',
    details: 'AMOLED 120Hz display, 50MP OIS camera, ready for instant local pickup.',
    shopName: 'Sri Sai Mobile Zone, Benz Circle',
    shopCity: 'Nidamanuru',
    distanceKm: 1.1,
    rating: 4.8,
    image: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=700&auto=format&fit=crop&q=80',
    inStock: true,
  },
  {
    id: 'prod-2',
    name: 'Studio ANC Wireless Headphones',
    category: 'Electronics',
    price: 4490,
    originalPrice: 5990,
    unit: '40hr Battery • Fast Charge',
    details: 'Active noise cancellation with live demo unit at MG Road showroom.',
    shopName: 'Deccan Digital Hub, MG Road',
    shopCity: 'Nidamanuru',
    distanceKm: 1.8,
    rating: 4.7,
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=700&auto=format&fit=crop&q=80',
    inStock: true,
  },
  {
    id: 'prod-3',
    name: 'Inverter Smart Air Purifier & AC Filter',
    category: 'Home Appliances',
    price: 11299,
    originalPrice: 13999,
    unit: 'True HEPA H13',
    details: 'Covers 450 sq.ft rooms with real-time AQI ring indicator.',
    shopName: 'Nanda Home Appliances, Patamata',
    shopCity: 'Nidamanuru',
    distanceKm: 2.3,
    rating: 4.6,
    image: 'https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=700&auto=format&fit=crop&q=80',
    inStock: true,
  },
  {
    id: 'prod-4',
    name: 'Handwoven Silk Ethnic Kurta Set',
    category: 'Fashion',
    price: 2650,
    originalPrice: 3400,
    unit: 'All Sizes • Custom Tailoring',
    details: 'Breathable festive cotton-silk blend curated by neighborhood boutiques.',
    shopName: 'Kalamkari Threads Boutique, Labbipet',
    shopCity: 'Nidamanuru',
    distanceKm: 1.4,
    rating: 4.9,
    image: 'https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?w=700&auto=format&fit=crop&q=80',
    inStock: true,
  },
  {
    id: 'prod-5',
    name: 'CloudStride Running Sneakers',
    category: 'Footwear',
    price: 3199,
    originalPrice: 4299,
    unit: 'UK 6–11 • Cushioned Sole',
    details: 'Lightweight breathable mesh knit with same-day local exchange.',
    shopName: 'Metro Walk Footwear,PVP Square',
    shopCity: 'Nidamanuru',
    distanceKm: 1.6,
    rating: 4.7,
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=700&auto=format&fit=crop&q=80',
    inStock: true,
  },
  {
    id: 'prod-6',
    name: 'Organic Farm Basket & Cold-Pressed Oils',
    category: 'Grocery Products',
    price: 780,
    originalPrice: 920,
    unit: '5kg Family Pack',
    details: 'Morning-harvested local vegetables, unpolished millets, and sesame oil.',
    shopName: 'GreenMart Organics, Suryaraopet',
    shopCity: 'Nidamanuru',
    distanceKm: 0.9,
    rating: 4.8,
    image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=700&auto=format&fit=crop&q=80',
    inStock: true,
  },
  {
    id: 'prod-7',
    name: 'Botanical Glow Vitamin-C Serum Kit',
    category: 'Beauty Products',
    price: 1250,
    originalPrice: 1599,
    unit: 'Dermatologist Verified',
    details: 'Paraben-free hydration kit stocked fresh at local beauty counters.',
    shopName: 'Glow Beauty Studio & Store',
    shopCity: 'Nidamanuru',
    distanceKm: 2.0,
    rating: 4.7,
    image: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=700&auto=format&fit=crop&q=80',
    inStock: true,
  },
  {
    id: 'prod-8',
    name: 'Digital BP Monitor & Pulse Oximeter',
    category: 'Healthcare Products',
    price: 1890,
    originalPrice: 2450,
    unit: '2-Year Replacement',
    details: 'Clinically calibrated home health kit available for express dispatch.',
    shopName: 'Sri Venkata Pharmacy',
    shopCity: 'Nidamanuru',
    distanceKm: 1.5,
    rating: 4.9,
    image: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=700&auto=format&fit=crop&q=80',
    inStock: true,
  },
];

export const SERVICE_CATEGORIES: ServiceCategoryItem[] = [
  { id: 'sc-repairs', name: 'Home Repairs', slug: 'home-repairs', tileBg: 'bg-orange-50', iconColor: '#EA580C' },
  { id: 'sc-electrician', name: 'Electricians', slug: 'electricians', tileBg: 'bg-amber-50', iconColor: '#D97706' },
  { id: 'sc-plumbers', name: 'Plumbers', slug: 'plumbers', tileBg: 'bg-sky-50', iconColor: '#0284C7' },
  { id: 'sc-ac', name: 'AC Services', slug: 'ac-services', tileBg: 'bg-cyan-50', iconColor: '#0891B2' },
  { id: 'sc-cleaning', name: 'Cleaning', slug: 'cleaning', tileBg: 'bg-emerald-50', iconColor: '#059669' },
  { id: 'sc-beauty', name: 'Beauty Services', slug: 'beauty-services', tileBg: 'bg-pink-50', iconColor: '#DB2777' },
  { id: 'sc-healthcare', name: 'Healthcare Services', slug: 'healthcare-services', tileBg: 'bg-teal-50', iconColor: '#0D9488' },
  { id: 'sc-professional', name: 'Professional Services', slug: 'professional-services', tileBg: 'bg-indigo-50', iconColor: '#4F46E5' },
];

export const SERVICE_EXPERTS: ServiceExpertItem[] = [
  {
    id: 'exp-1',
    name: 'Ramesh Varma',
    role: 'Master Electrician & Smart Panel Pro',
    category: 'Electricians',
    skills: ['Inverter Setup', 'MCB Faults', 'EV Charger', 'Concealed Wiring'],
    location: 'Benz Circle • 1.2 km',
    city: 'Nidamanuru',
    availability: 'Available in 25 mins',
    rating: 4.9,
    jobsCompleted: 640,
    startingPrice: '₹249 visit',
    avatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=500&auto=format&fit=crop&q=80',
    phone: '9848011223',
    whatsapp: '919848011223',
  },
  {
    id: 'exp-2',
    name: 'Karthik AquaFlow Team',
    role: 'Senior Plumbing & Leak Diagnostics',
    category: 'Plumbers',
    skills: ['Motor Fitting', 'Leak Sealing', 'Bathroom Remodel', 'Geyser Line'],
    location: 'Patamata • 1.7 km',
    city: 'Nidamanuru',
    availability: 'Available Today',
    rating: 4.8,
    jobsCompleted: 512,
    startingPrice: '₹299 visit',
    avatar: 'https://images.unsplash.com/photo-1581578731548-c6464c695295?w=500&auto=format&fit=crop&q=80',
    phone: '9848022334',
    whatsapp: '919848022334',
  },
  {
    id: 'exp-3',
    name: 'CoolCare HVAC Specialists',
    role: 'Split & Window AC Certified Tech',
    category: 'AC Services',
    skills: ['Foam Jet Wash', 'Gas Refill R32', 'PCB Repair', 'Installation'],
    location: 'MG Road • 1.4 km',
    city: 'Nidamanuru',
    availability: 'Available Now',
    rating: 4.9,
    jobsCompleted: 890,
    startingPrice: '₹499 service',
    avatar: 'https://images.unsplash.com/photo-1540569014015-19a7be504e3a?w=500&auto=format&fit=crop&q=80',
    phone: '9848033445',
    whatsapp: '919848033445',
  },
  {
    id: 'exp-4',
    name: 'SparkleNest Home Care',
    role: 'Deep Sanitization & Sofa Spa',
    category: 'Cleaning',
    skills: ['Kitchen Degrease', 'Full Home Deep Clean', 'Sofa Shampoo'],
    location: 'Suryaraopet • 2.1 km',
    city: 'Nidamanuru',
    availability: 'Slots open today',
    rating: 4.7,
    jobsCompleted: 430,
    startingPrice: '₹799 pack',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=500&auto=format&fit=crop&q=80',
    phone: '9848044556',
    whatsapp: '919848044556',
  },
  {
    id: 'exp-5',
    name: 'Ananya Bridal & Wellness',
    role: 'At-Home Salon & Skin Therapist',
    category: 'Beauty Services',
    skills: ['Bridal Makeup', 'Organic Facial', 'Hair Spa'],
    location: 'Labbipet • 1.9 km',
    city: 'Nidamanuru',
    availability: 'Available Today',
    rating: 4.9,
    jobsCompleted: 375,
    startingPrice: '₹699 session',
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=500&auto=format&fit=crop&q=80',
    phone: '9848055667',
    whatsapp: '919848055667',
  },
  {
    id: 'exp-6',
    name: 'Dr. Prasad Physio & Home Nurse',
    role: 'Home Healthcare & Diagnostics',
    category: 'Healthcare Services',
    skills: ['Physiotherapy', 'Blood Sample Pickup', 'Elder Care'],
    location: 'Governorpet • 1.5 km',
    city: 'Nidamanuru',
    availability: '24/7 On-Call',
    rating: 4.9,
    jobsCompleted: 710,
    startingPrice: '₹399 consult',
    avatar: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=500&auto=format&fit=crop&q=80',
    phone: '9848066778',
    whatsapp: '919848066778',
  },
  {
    id: 'exp-7',
    name: 'Surya Carpentry & Modular Fix',
    role: 'All-in-One Home Repair Expert',
    category: 'Home Repairs',
    skills: ['Door Hinges', 'Wardrobe Lock', 'TV Wall Mount', 'Waterproofing'],
    location: 'Auto Nagar • 2.4 km',
    city: 'Nidamanuru',
    availability: 'Available Today',
    rating: 4.8,
    jobsCompleted: 520,
    startingPrice: '₹299 visit',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=500&auto=format&fit=crop&q=80',
    phone: '9848077889',
    whatsapp: '919848077889',
  },
  {
    id: 'exp-8',
    name: 'CA Kiran Tax & GST Advisory',
    role: 'Business Registration & CA Pro',
    category: 'Professional Services',
    skills: ['GST Filing', 'Shop License', 'ITR Audit', 'MSME Udyam'],
    location: 'Benz Circle • 1.3 km',
    city: 'Nidamanuru',
    availability: 'Consult today',
    rating: 4.9,
    jobsCompleted: 310,
    startingPrice: '₹999 consult',
    avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=500&auto=format&fit=crop&q=80',
    phone: '9848088990',
    whatsapp: '919848088990',
  },
];

export const LOCAL_REELS: LocalReelItem[] = [
  {
    id: 'reel-1',
    type: 'Shop',
    badgeLabel: 'Shop Reel',
    badgeBg: 'bg-orange-500 text-white',
    title: 'Trendy Styles Near You',
    businessName: 'Kalamkari Trends Boutique',
    subjectName: 'Festive Linen & Silk Drops',
    city: 'Nidamanuru',
    views: '2.5K views',
    likes: 342,
    duration: '0:28',
    thumbnail: 'https://images.unsplash.com/photo-1567401893414-76b7b1e5a7a5?w=600&auto=format&fit=crop&q=80',
    description: 'Walk inside our Labbipet studio showcasing fresh pastel handloom arrivals and custom fittings.',
  },
  {
    id: 'reel-2',
    type: 'Product',
    badgeLabel: 'Product Reel',
    badgeBg: 'bg-fuchsia-500 text-white',
    title: 'Latest Smartphones',
    businessName: 'Sri Sai Mobile Zone',
    subjectName: 'Galaxy Neo 5G Unboxing',
    city: 'Nidamanuru',
    views: '1.8K views',
    likes: 215,
    duration: '0:34',
    thumbnail: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=600&auto=format&fit=crop&q=80',
    description: 'Hands-on camera comparison and exchange offers available in-store today at Benz Circle.',
  },
  {
    id: 'reel-3',
    type: 'Shop',
    badgeLabel: 'Shop Reel',
    badgeBg: 'bg-emerald-500 text-white',
    title: 'Delicious Biryani',
    businessName: 'The Food Court Kitchen',
    subjectName: 'Saffron Charcoal Dum Biryani',
    city: 'Nidamanuru',
    views: '3.1K views',
    likes: 489,
    duration: '0:24',
    thumbnail: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&auto=format&fit=crop&q=80',
    description: 'Freshly sealed handi opened live! Zero middleman commission when booking direct tables.',
  },
  {
    id: 'reel-4',
    type: 'Service',
    badgeLabel: 'Service Reel',
    badgeBg: 'bg-sky-500 text-white',
    title: 'Expert Plumbing',
    businessName: 'Karthik AquaFlow Pros',
    subjectName: '15-Min Pressure Fix Demo',
    city: 'Nidamanuru',
    views: '1.7K views',
    likes: 176,
    duration: '0:31',
    thumbnail: 'https://images.unsplash.com/photo-1581578731548-c6464c695295?w=600&auto=format&fit=crop&q=80',
    description: 'See how our thermal leak detector pinpoints hidden pipe cracks without breaking tiles.',
  },
  {
    id: 'reel-5',
    type: 'Product',
    badgeLabel: 'Product Reel',
    badgeBg: 'bg-fuchsia-500 text-white',
    title: 'Smart ANC Audio Tour',
    businessName: 'Deccan Digital Hub',
    subjectName: 'Studio Wireless ANC',
    city: 'Hyderabad',
    views: '2.2K views',
    likes: 290,
    duration: '0:27',
    thumbnail: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop&q=80',
    description: 'Quick soundstage test right at our MG Road gadget counter.',
  },
  {
    id: 'reel-6',
    type: 'Service',
    badgeLabel: 'Service Reel',
    badgeBg: 'bg-sky-500 text-white',
    title: 'Foam-Jet AC Spa',
    businessName: 'CoolCare HVAC Specialists',
    subjectName: 'Summer Cooling Tune-Up',
    city: 'Nidamanuru',
    views: '2.9K views',
    likes: 412,
    duration: '0:29',
    thumbnail: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=600&auto=format&fit=crop&q=80',
    description: 'Before and after coil airflow boost tested with a digital anemometer.',
  },
];

export const NEARBY_BUSINESSES: NearbyBusinessCard[] = [
  {
    id: 'nb-1',
    slug: 'the-food-court',
    name: 'The Food Court',
    category: 'Restaurants & Family Dining',
    type: 'Shop',
    rating: 4.5,
    reviewsLabel: '1.2k reviews',
    distanceKm: 1.2,
    city: 'Nidamanuru',
    area: 'MG Road, Labbipet',
    isOpen: true,
    openHours: 'Open till 11:30 PM',
    image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=700&auto=format&fit=crop&q=80',
    phone: '9848012340',
    whatsapp: '919848012340',
    mapX: 28,
    mapY: 42,
  },
  {
    id: 'nb-2',
    slug: 'sri-venkata-pharmacy',
    name: 'Sri Venkata Pharmacy',
    category: '24/7 Pharmacy & Diagnostics',
    type: 'Shop',
    rating: 4.6,
    reviewsLabel: '840 reviews',
    distanceKm: 1.5,
    city: 'Nidamanuru',
    area: 'Benz Circle Main Rd',
    isOpen: true,
    openHours: 'Open 24 Hours',
    image: 'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=700&auto=format&fit=crop&q=80',
    phone: '9848098765',
    whatsapp: '919848098765',
    mapX: 54,
    mapY: 28,
  },
  {
    id: 'nb-3',
    slug: 'glow-beauty-salon',
    name: 'Glow Beauty Salon',
    category: 'Beauty Salon & Wellness Spa',
    type: 'Service',
    rating: 4.7,
    reviewsLabel: '520 reviews',
    distanceKm: 2.0,
    city: 'Nidamanuru',
    area: 'Suryaraopet High St',
    isOpen: true,
    openHours: '10:00 AM – 9:00 PM',
    image: 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=700&auto=format&fit=crop&q=80',
    phone: '9848054321',
    whatsapp: '919848054321',
    mapX: 74,
    mapY: 60,
  },
  {
    id: 'nb-4',
    slug: 'deccan-digital-hub',
    name: 'Deccan Digital Hub',
    category: 'Electronics & Smart Gadgets',
    type: 'Shop',
    rating: 4.8,
    reviewsLabel: '690 reviews',
    distanceKm: 1.8,
    city: 'Hyderabad',
    area: 'Ameerpet Tech Lane',
    isOpen: true,
    openHours: '10:00 AM – 9:30 PM',
    image: 'https://images.unsplash.com/photo-1498049794561-7780e7231661?w=700&auto=format&fit=crop&q=80',
    phone: '9849012345',
    whatsapp: '919849012345',
    mapX: 40,
    mapY: 68,
  },
  {
    id: 'nb-5',
    slug: 'coolcare-hvac-pros',
    name: 'CoolCare HVAC Specialists',
    category: 'AC & Home Repair Experts',
    type: 'Service',
    rating: 4.9,
    reviewsLabel: '890 reviews',
    distanceKm: 1.4,
    city: 'Mumbai',
    area: 'Andheri West Link Rd',
    isOpen: true,
    openHours: 'Available On-Call',
    image: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=700&auto=format&fit=crop&q=80',
    phone: '9820011223',
    whatsapp: '919820011223',
    mapX: 64,
    mapY: 40,
  },
  {
    id: 'nb-6',
    slug: 'greenmart-organics',
    name: 'GreenMart Organics',
    category: 'Fresh Groceries & Millets',
    type: 'Shop',
    rating: 4.8,
    reviewsLabel: '430 reviews',
    distanceKm: 0.9,
    city: 'Nidamanuru',
    area: 'Patamata High Rd',
    isOpen: true,
    openHours: '6:30 AM – 10:00 PM',
    image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=700&auto=format&fit=crop&q=80',
    phone: '9848077112',
    whatsapp: '919848077112',
    mapX: 20,
    mapY: 64,
  },
];

export const LOCAL_EVENTS: LocalEventItem[] = [
  {
    id: 'evt-1',
    title: 'Nidamanuru Night Food & Craft Carnival',
    category: 'Food & Music',
    date: 'This Weekend • 5:00 PM – 11:00 PM',
    venue: 'Berm Park Riverfront, Nidamanuru',
    city: 'Nidamanuru',
    offerTag: 'All-Access Free Entry + 20% Stalls',
    description: '40+ hyperlocal food counters, artisan handloom stalls, live acoustic bands, and Needora partner giveaways.',
    image: 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=800&auto=format&fit=crop&q=80',
    passesLeft: 120,
  },
  {
    id: 'evt-2',
    title: 'Hyperlocal Tech & Smart Home Expo',
    category: 'Gadgets & Home',
    date: 'Sat–Sun • 10:00 AM – 8:00 PM',
    venue: 'SS Convention Center, MG Road',
    city: 'Nidamanuru',
    offerTag: 'Flat ₹2,000 Spot Voucher',
    description: 'Live demos from neighborhood electronics showrooms, solar home inverters, and smart security installers.',
    image: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&auto=format&fit=crop&q=80',
    passesLeft: 85,
  },
  {
    id: 'evt-3',
    title: 'Neighborhood Health & Wellness Camp',
    category: 'Healthcare',
    date: 'Every Sunday • 7:00 AM – 1:00 PM',
    venue: 'Indira Gandhi Municipal Stadium Ground',
    city: 'Nidamanuru',
    offerTag: 'Free BP, Sugar & Physio Check',
    description: 'Hosted by verified Needora pharmacies and diagnostic clinics with complimentary starter wellness hampers.',
    image: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800&auto=format&fit=crop&q=80',
    passesLeft: 200,
  },
  {
    id: 'evt-4',
    title: 'Zero-Fee Bridal & Ethnic Boutique Showcase',
    category: 'Fashion & Beauty',
    date: 'Next Friday • 11:00 AM – 9:00 PM',
    venue: 'PVP Square Atrium, Labbipet',
    city: 'Nidamanuru',
    offerTag: 'Up to 35% Partner Offer',
    description: 'Meet local boutique designers, salon stylists, and jewelry craftsmen directly with zero booking middleman fees.',
    image: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=800&auto=format&fit=crop&q=80',
    passesLeft: 64,
  },
];
