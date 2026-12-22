import 'server-only';

export interface LocalRetailer {
  id: string;
  slug: string;
  business_name: string;
  primary_category: string;
  address_line: string;
  city: string;
  state: string;
  pincode: string;
  latitude: number;
  longitude: number;
  kyc_status: 'approved';
  is_active: true;
  description: string;
  contact_phone: string;
  logo_url: string;
  cover_image_url: string;
}

export interface LocalProduct {
  id: string;
  slug: string;
  retailer_id: string;
  product_name: string;
  brand: string;
  category: string;
  sub_category: string;
  description: string;
  base_price: number;
  mrp: number;
  is_available: true;
  in_stock: true;
  is_active: true;
  moderation_status: 'published';
  image_paths: string[];
  stock_qty: number;
  updated_at: string;
}

export interface LocalProvider {
  id: string;
  slug: string;
  provider_name: string;
  primary_category: string;
  skills: string[];
  workshop_address: string;
  city: string;
  state: string;
  latitude: number;
  longitude: number;
  is_online: true;
  approval_status: 'active';
  is_active: true;
  operating_radius_km: number;
  description: string;
  contact_phone: string;
  working_hours: string;
  service_localities: string[];
  profile_image_url: string;
}

export interface LocalService {
  id: string;
  slug: string;
  provider_id: string;
  service_name: string;
  category: string;
  description: string;
  image_paths: string[];
  price_inr: number;
  additional_charges_note: string;
  is_active: true;
  moderation_status: 'published';
}

export interface LocalReel {
  id: string;
  retailer_id: string | null;
  provider_id: string | null;
  product_id: string | null;
  title: string;
  caption: string;
  video_storage_path: string;
  thumbnail_storage_path: string;
  video_duration_seconds: number;
  is_active: true;
  moderation_status: 'published';
  created_at: string;
}

export interface LocalEvent {
  id: string;
  slug: string;
  title: string;
  category: string;
  venue: string;
  city: string;
  starts_at: string;
  ends_at: string;
  entry_fee_inr: number;
  description: string;
  cover_image_url: string;
  organizer_name: string;
  is_published: true;
}

export interface LocalPost {
  id: string;
  businessId: string;
  businessName: string;
  authorName: string;
  content: string;
  imageUrl: string;
  createdAt: string;
  likes: string[];
  comments: Array<{ id: string; text: string; userName: string; createdAt: string }>;
}

const NOW_ISO = '2026-12-08T09:30:00.000Z';

export const LOCAL_CATEGORIES = [
  { id: '11111111-1111-4111-8111-111111111001', name: 'Electronics', slug: 'electronics', icon_name: 'Tv', category_type: 'product', display_order: 1, is_active: true },
  { id: '11111111-1111-4111-8111-111111111002', name: 'Groceries', slug: 'groceries', icon_name: 'ShoppingBasket', category_type: 'product', display_order: 2, is_active: true },
  { id: '11111111-1111-4111-8111-111111111003', name: 'Restaurants', slug: 'restaurants', icon_name: 'Utensils', category_type: 'shop', display_order: 3, is_active: true },
  { id: '11111111-1111-4111-8111-111111111004', name: 'Home Services', slug: 'home-services', icon_name: 'Wrench', category_type: 'service', display_order: 4, is_active: true },
  { id: '11111111-1111-4111-8111-111111111005', name: 'Pharmacy', slug: 'pharmacy', icon_name: 'Pill', category_type: 'shop', display_order: 5, is_active: true },
  { id: '11111111-1111-4111-8111-111111111006', name: 'Home Decor', slug: 'home-decor', icon_name: 'Armchair', category_type: 'product', display_order: 6, is_active: true },
  { id: '11111111-1111-4111-8111-111111111007', name: 'Fashion', slug: 'fashion', icon_name: 'Shirt', category_type: 'product', display_order: 7, is_active: true },
  { id: '11111111-1111-4111-8111-111111111008', name: 'Beauty & Spa', slug: 'beauty-spa', icon_name: 'Sparkles', category_type: 'service', display_order: 8, is_active: true },
];

export const LOCAL_RETAILERS: LocalRetailer[] = [
  {
    id: '22222222-2222-4222-8222-222222222001',
    slug: 'vijay-digitals-nidamanuru',
    business_name: 'Vijay Digitals & Appliances',
    primary_category: 'Electronics',
    address_line: 'NH-16 Main Road, Near Bus Stop, Nidamanuru',
    city: 'Nidamanuru',
    state: 'Andhra Pradesh',
    pincode: '521104',
    latitude: 16.5262,
    longitude: 80.7066,
    kyc_status: 'approved',
    is_active: true,
    description: 'Authorised Daikin, LG, and Sony showroom in Nidamanuru with same-day delivery and verified technician installation.',
    contact_phone: '+919866011410',
    logo_url: '/images/catalog/electronics-daikin-ac.webp',
    cover_image_url: '/images/catalog/electronics-smart-tv.jpg',
  },
  {
    id: '22222222-2222-4222-8222-222222222002',
    slug: 'sri-lakshmi-organic-mart',
    business_name: 'Sri Lakshmi Organic & Fresh Mart',
    primary_category: 'Groceries',
    address_line: 'Enikepadu Cross Road, Nidamanuru',
    city: 'Nidamanuru',
    state: 'Andhra Pradesh',
    pincode: '521104',
    latitude: 16.5218,
    longitude: 80.6994,
    kyc_status: 'approved',
    is_active: true,
    description: 'Farm-fresh seasonal produce, cold-pressed oils, millets, and Andhra spices delivered across Nidamanuru and Ramavarapadu.',
    contact_phone: '+919866022410',
    logo_url: '/images/catalog/grocery-fresh-produce.webp',
    cover_image_url: '/images/catalog/grocery-organic-basket.webp',
  },
  {
    id: '22222222-2222-4222-8222-222222222003',
    slug: 'amaravati-spice-kitchen',
    business_name: 'Amaravati Spice Kitchen & Cafe',
    primary_category: 'Restaurants',
    address_line: 'Ring Road Junction, Ramavarapadu',
    city: 'Ramavarapadu',
    state: 'Andhra Pradesh',
    pincode: '521108',
    latitude: 16.5241,
    longitude: 80.6812,
    kyc_status: 'approved',
    is_active: true,
    description: 'Authentic Andhra Dum Biryani, traditional South Indian meals, and slow-roasted filter coffee.',
    contact_phone: '+919866033410',
    logo_url: '/images/catalog/dining-dum-biryani.webp',
    cover_image_url: '/images/catalog/dining-south-indian-meals.webp',
  },
  {
    id: '22222222-2222-4222-8222-222222222004',
    slug: 'medplus-care-nidamanuru',
    business_name: 'Arogya Care Pharmacy & Wellness',
    primary_category: 'Pharmacy',
    address_line: 'Opposite School of Planning, Nidamanuru',
    city: 'Nidamanuru',
    state: 'Andhra Pradesh',
    pincode: '521104',
    latitude: 16.5284,
    longitude: 80.7112,
    kyc_status: 'approved',
    is_active: true,
    description: 'Licensed neighbourhood pharmacy offering prescription medicines, BP monitors, derm-care, and daily wellness essentials.',
    contact_phone: '+919866044410',
    logo_url: '/images/catalog/pharmacy-bp-kit.webp',
    cover_image_url: '/images/catalog/pharmacy-vitamins.jpg',
  },
  {
    id: '22222222-2222-4222-8222-222222222005',
    slug: 'godavari-craft-interiors',
    business_name: 'Godavari Craft & Home Decor',
    primary_category: 'Home Decor',
    address_line: 'Benz Circle Service Road, Vijayawada',
    city: 'Vijayawada',
    state: 'Andhra Pradesh',
    pincode: '520010',
    latitude: 16.4998,
    longitude: 80.6562,
    kyc_status: 'approved',
    is_active: true,
    description: 'Handcrafted teak furniture, cane lounge chairs, warm ambient lighting, and curated living room furnishings.',
    contact_phone: '+919866055410',
    logo_url: '/images/catalog/homedecor-cane-chair.webp',
    cover_image_url: '/images/catalog/homedecor-living-sofa.jpg',
  },
  {
    id: '22222222-2222-4222-8222-222222222006',
    slug: 'kalamkari-loom-studio',
    business_name: 'Kalamkari Loom & Footwear Studio',
    primary_category: 'Fashion',
    address_line: 'MG Road, Labbipet, Vijayawada',
    city: 'Vijayawada',
    state: 'Andhra Pradesh',
    pincode: '520010',
    latitude: 16.5045,
    longitude: 80.6425,
    kyc_status: 'approved',
    is_active: true,
    description: 'Handwoven ethnic kurtas, festive ensembles, and lightweight everyday running sneakers with in-store trial.',
    contact_phone: '+919866066410',
    logo_url: '/images/catalog/fashion-ethnic-wardrobe.jpg',
    cover_image_url: '/images/catalog/fashion-kurta-sneakers.webp',
  },
];

export const LOCAL_PRODUCTS: LocalProduct[] = [
  {
    id: '33333333-3333-4333-8333-333333333001',
    slug: 'daikin-1-5-ton-5-star-inverter-ac',
    retailer_id: '22222222-2222-4222-8222-222222222001',
    product_name: 'Daikin 1.5 Ton 5-Star Inverter Split AC',
    brand: 'Daikin',
    category: 'Electronics',
    sub_category: 'Air Conditioners',
    description: 'Copper condenser, Dew Clean technology, PM 2.5 filter, and same-day installation support in Nidamanuru & Vijayawada.',
    base_price: 42990,
    mrp: 58400,
    is_available: true,
    in_stock: true,
    is_active: true,
    moderation_status: 'published',
    image_paths: ['/images/catalog/electronics-daikin-ac.webp'],
    stock_qty: 14,
    updated_at: NOW_ISO,
  },
  {
    id: '33333333-3333-4333-8333-333333333002',
    slug: 'sony-55-inch-4k-bravia-smart-tv',
    retailer_id: '22222222-2222-4222-8222-222222222001',
    product_name: 'Sony Bravia 55" 4K Ultra HD Google TV',
    brand: 'Sony',
    category: 'Electronics',
    sub_category: 'Smart TVs',
    description: '4K HDR Processor X1, Dolby Vision & Atmos, live showroom demo available at Vijay Digitals Nidamanuru.',
    base_price: 54990,
    mrp: 74900,
    is_available: true,
    in_stock: true,
    is_active: true,
    moderation_status: 'published',
    image_paths: ['/images/catalog/electronics-smart-tv.jpg'],
    stock_qty: 8,
    updated_at: NOW_ISO,
  },
  {
    id: '33333333-3333-4333-8333-333333333003',
    slug: 'studio-anc-wireless-headphones',
    retailer_id: '22222222-2222-4222-8222-222222222001',
    product_name: 'Acoustic Pro ANC Wireless Headphones',
    brand: 'Sony',
    category: 'Electronics',
    sub_category: 'Audio',
    description: '35-hour battery life, adaptive noise cancellation, multipoint Bluetooth, and official 1-year warranty.',
    base_price: 8990,
    mrp: 12990,
    is_available: true,
    in_stock: true,
    is_active: true,
    moderation_status: 'published',
    image_paths: ['/images/catalog/electronics-headphones.jpg'],
    stock_qty: 22,
    updated_at: NOW_ISO,
  },
  {
    id: '33333333-3333-4333-8333-333333333004',
    slug: 'nidamanuru-organic-harvest-basket',
    retailer_id: '22222222-2222-4222-8222-222222222002',
    product_name: 'Weekly Organic Farm Harvest Basket (6 kg)',
    brand: 'Sri Lakshmi Farms',
    category: 'Groceries',
    sub_category: 'Fresh Produce',
    description: 'Pesticide-free leafy greens, country tomatoes, okra, curry leaves, and seasonal fruits picked at dawn.',
    base_price: 590,
    mrp: 720,
    is_available: true,
    in_stock: true,
    is_active: true,
    moderation_status: 'published',
    image_paths: ['/images/catalog/grocery-organic-basket.webp'],
    stock_qty: 35,
    updated_at: NOW_ISO,
  },
  {
    id: '33333333-3333-4333-8333-333333333005',
    slug: 'guntur-spices-and-millets-combo',
    retailer_id: '22222222-2222-4222-8222-222222222002',
    product_name: 'Guntur Spice & Foxtail Millet Pantry Pack',
    brand: 'Sri Lakshmi Organic',
    category: 'Groceries',
    sub_category: 'Spices & Grains',
    description: 'Sun-dried Guntur chilli powder, organic turmeric, cold-pressed groundnut oil, and unpolished foxtail millet.',
    base_price: 840,
    mrp: 990,
    is_available: true,
    in_stock: true,
    is_active: true,
    moderation_status: 'published',
    image_paths: ['/images/catalog/grocery-spices-grains.webp'],
    stock_qty: 40,
    updated_at: NOW_ISO,
  },
  {
    id: '33333333-3333-4333-8333-333333333006',
    slug: 'royal-andhra-dum-biryani-family-pack',
    retailer_id: '22222222-2222-4222-8222-222222222003',
    product_name: 'Royal Andhra Dum Biryani Family Handi',
    brand: 'Amaravati Spice Kitchen',
    category: 'Restaurants',
    sub_category: 'Biryani',
    description: 'Slow-cooked saffron basmati handi served with mirchi ka salan, roasted cashew garnish, and onion raita (serves 4).',
    base_price: 780,
    mrp: 880,
    is_available: true,
    in_stock: true,
    is_active: true,
    moderation_status: 'published',
    image_paths: ['/images/catalog/dining-dum-biryani.webp'],
    stock_qty: 50,
    updated_at: NOW_ISO,
  },
  {
    id: '33333333-3333-4333-8333-333333333007',
    slug: 'digital-blood-pressure-monitor-kit',
    retailer_id: '22222222-2222-4222-8222-222222222004',
    product_name: 'Clinically Validated Digital BP Monitor Kit',
    brand: 'Omron',
    category: 'Pharmacy',
    sub_category: 'Home Diagnostics',
    description: 'Intellisense cuff technology, irregular heartbeat alert, 60-reading memory, and 3-year brand warranty.',
    base_price: 2150,
    mrp: 2790,
    is_available: true,
    in_stock: true,
    is_active: true,
    moderation_status: 'published',
    image_paths: ['/images/catalog/pharmacy-bp-kit.webp'],
    stock_qty: 18,
    updated_at: NOW_ISO,
  },
  {
    id: '33333333-3333-4333-8333-333333333008',
    slug: 'handcrafted-teak-cane-lounge-chair',
    retailer_id: '22222222-2222-4222-8222-222222222005',
    product_name: 'Handcrafted Teak & Woven Cane Lounge Chair',
    brand: 'Godavari Craft',
    category: 'Home Decor',
    sub_category: 'Room Furniture',
    description: 'Seasoned Burma teak frame with natural rattan cane weave and linen cushion — made by Vijayawada artisans.',
    base_price: 11400,
    mrp: 14500,
    is_available: true,
    in_stock: true,
    is_active: true,
    moderation_status: 'published',
    image_paths: ['/images/catalog/homedecor-cane-chair.webp'],
    stock_qty: 6,
    updated_at: NOW_ISO,
  },
  {
    id: '33333333-3333-4333-8333-333333333009',
    slug: 'warm-brass-ambient-table-lamp',
    retailer_id: '22222222-2222-4222-8222-222222222005',
    product_name: 'Warm Brass & Linen Ambient Table Lamp',
    brand: 'Godavari Craft',
    category: 'Home Decor',
    sub_category: 'Lamps & Lights',
    description: 'Dimmable warm-white LED glow with brushed antique brass base — ideal for living rooms and study corners.',
    base_price: 2890,
    mrp: 3600,
    is_available: true,
    in_stock: true,
    is_active: true,
    moderation_status: 'published',
    image_paths: ['/images/catalog/homedecor-warm-lamp.jpg'],
    stock_qty: 15,
    updated_at: NOW_ISO,
  },
  {
    id: '33333333-3333-4333-8333-333333333010',
    slug: 'breathable-cloud-running-sneakers',
    retailer_id: '22222222-2222-4222-8222-222222222006',
    product_name: 'CloudStride Breathable Running Sneakers',
    brand: 'Kalamkari Studio',
    category: 'Fashion',
    sub_category: 'Footwear',
    description: 'Ultra-light knit upper with responsive EVA sole; available for instant size exchange at Labbipet store.',
    base_price: 2499,
    mrp: 3499,
    is_available: true,
    in_stock: true,
    is_active: true,
    moderation_status: 'published',
    image_paths: ['/images/catalog/fashion-running-sneakers.jpg'],
    stock_qty: 28,
    updated_at: NOW_ISO,
  },
];

export const LOCAL_PROVIDERS: LocalProvider[] = [
  {
    id: '44444444-4444-4444-8444-444444444001',
    slug: 'sai-cooltech-ac-services',
    provider_name: 'Sai CoolTech AC & Appliance Care',
    primary_category: 'Home Services',
    skills: ['Split AC Jet Servicing', 'Gas Refilling', 'PCB Repair', 'Refrigerator & Washing Machine'],
    workshop_address: 'Enikepadu Main Road, Nidamanuru',
    city: 'Nidamanuru',
    state: 'Andhra Pradesh',
    latitude: 16.5248,
    longitude: 80.7031,
    is_online: true,
    approval_status: 'active',
    is_active: true,
    operating_radius_km: 12,
    description: 'Certified HVAC technicians with 9+ years experience serving Nidamanuru, Ramavarapadu, and Benz Circle. Zero platform fee — settle directly at doorstep.',
    contact_phone: '+919848011220',
    working_hours: '08:00 AM – 09:00 PM',
    service_localities: ['Nidamanuru', 'Ramavarapadu', 'Enikepadu', 'Poranki', 'Benz Circle'],
    profile_image_url: '/images/catalog/service-ac-technician.jpg',
  },
  {
    id: '44444444-4444-4444-8444-444444444002',
    slug: 'vijayawada-spark-electricians',
    provider_name: 'Lakshmi Spark Electricals & Inverter Care',
    primary_category: 'Home Services',
    skills: ['MCB & DB Panel', 'Inverter Installation', 'Ceiling Fan & Lighting', 'Short-Circuit Faults'],
    workshop_address: 'Prasadampadu Junction, Ramavarapadu',
    city: 'Ramavarapadu',
    state: 'Andhra Pradesh',
    latitude: 16.5226,
    longitude: 80.6884,
    is_online: true,
    approval_status: 'active',
    is_active: true,
    operating_radius_km: 10,
    description: 'Licensed A-grade electricians for emergency tripping diagnostics, inverter hookups, and full home wiring.',
    contact_phone: '+919848022330',
    working_hours: '07:30 AM – 09:30 PM',
    service_localities: ['Ramavarapadu', 'Nidamanuru', 'Gunadala', 'Patamata'],
    profile_image_url: '/images/catalog/service-electrician-panel.jpg',
  },
  {
    id: '44444444-4444-4444-8444-444444444003',
    slug: 'krishna-rapid-plumbers',
    provider_name: 'Krishna Rapid Plumbing & Bath Fitters',
    primary_category: 'Home Services',
    skills: ['Leak Detection', 'Tap & Mixer Replacement', 'Overhead Tank & Motor', 'Bathroom Fittings'],
    workshop_address: 'Patamata Lanka, Vijayawada',
    city: 'Vijayawada',
    state: 'Andhra Pradesh',
    latitude: 16.4972,
    longitude: 80.6638,
    is_online: true,
    approval_status: 'active',
    is_active: true,
    operating_radius_km: 12,
    description: 'Fast 45-minute doorstep arrival for concealed pipe leaks, Jaquar/Hindware tap installs, and motor repairs.',
    contact_phone: '+919848033440',
    working_hours: '07:00 AM – 08:30 PM',
    service_localities: ['Vijayawada', 'Patamata', 'Benz Circle', 'Nidamanuru', 'Ramavarapadu'],
    profile_image_url: '/images/catalog/service-plumber-tap.jpg',
  },
  {
    id: '44444444-4444-4444-8444-444444444004',
    slug: 'pristine-home-deep-cleaners',
    provider_name: 'Pristine Eco Home & Kitchen Cleaning',
    primary_category: 'Home Services',
    skills: ['Full Home Deep Clean', 'Kitchen Chimney Degrease', 'Sofa Steam Wash', 'Move-in Sanitization'],
    workshop_address: 'Currency Nagar, Vijayawada',
    city: 'Vijayawada',
    state: 'Andhra Pradesh',
    latitude: 16.5179,
    longitude: 80.6695,
    is_online: true,
    approval_status: 'active',
    is_active: true,
    operating_radius_km: 15,
    description: 'Background-verified 3-member cleaning crew with industrial vacuum scrubbers and non-toxic eco solutions.',
    contact_phone: '+919848044550',
    working_hours: '08:00 AM – 07:00 PM',
    service_localities: ['Vijayawada', 'Nidamanuru', 'Ramavarapadu', 'Labbipet'],
    profile_image_url: '/images/catalog/service-cleaning-home.jpg',
  },
  {
    id: '44444444-4444-4444-8444-444444444005',
    slug: 'aura-botanical-salon-at-home',
    provider_name: 'Aura Botanical Salon & Skin Studio',
    primary_category: 'Beauty & Spa',
    skills: ['Organic Facial', 'Hair Spa & Keratin', 'Bridal Styling', 'Manicure & Pedicure'],
    workshop_address: 'Labbipet Main Road, Vijayawada',
    city: 'Vijayawada',
    state: 'Andhra Pradesh',
    latitude: 16.5038,
    longitude: 80.6461,
    is_online: true,
    approval_status: 'active',
    is_active: true,
    operating_radius_km: 12,
    description: 'Salon-grade botanical facials and styling delivered at home or in-studio with sealed single-use kits.',
    contact_phone: '+919848055660',
    working_hours: '09:30 AM – 08:30 PM',
    service_localities: ['Vijayawada', 'Benz Circle', 'Nidamanuru', 'Ramavarapadu'],
    profile_image_url: '/images/catalog/service-beauty-salon.jpg',
  },
];

export const LOCAL_SERVICES: LocalService[] = [
  {
    id: '55555555-5555-4555-8555-555555555001',
    slug: 'split-ac-foam-jet-servicing-nidamanuru',
    provider_id: '44444444-4444-4444-8444-444444444001',
    service_name: 'Split AC Foam-Jet Deep Service & Cooling Check',
    category: 'Home Services',
    description: 'High-pressure foam cleaning of indoor coils, outdoor unit wash, drain flush, and gas pressure inspection.',
    image_paths: ['/images/catalog/service-ac-technician.jpg', '/images/catalog/service-ac-cooling-check.webp'],
    price_inr: 499,
    additional_charges_note: 'Starting inspection & jet wash fee. Spare parts or gas top-up quoted transparently before work begins.',
    is_active: true,
    moderation_status: 'published',
  },
  {
    id: '55555555-5555-4555-8555-555555555002',
    slug: 'appliance-repair-washing-machine-fridge',
    provider_id: '44444444-4444-4444-8444-444444444001',
    service_name: 'Washing Machine & Refrigerator Doorstep Diagnosis',
    category: 'Home Services',
    description: 'Complete fault check for front/top-load washers and double-door inverter refrigerators with genuine spares.',
    image_paths: ['/images/catalog/service-appliance-repair.jpg'],
    price_inr: 249,
    additional_charges_note: 'Inspection fee adjusted into final repair bill if you proceed.',
    is_active: true,
    moderation_status: 'published',
  },
  {
    id: '55555555-5555-4555-8555-555555555003',
    slug: 'emergency-electrician-mcb-inverter-setup',
    provider_id: '44444444-4444-4444-8444-444444444002',
    service_name: 'Licensed Electrician — MCB, Wiring & Inverter Check',
    category: 'Home Services',
    description: 'Doorstep troubleshooting for breaker trips, inverter backup wiring, ceiling fans, and switchboard upgrades.',
    image_paths: ['/images/catalog/service-electrician-panel.jpg', '/images/catalog/service-electrician-wiring.jpg'],
    price_inr: 199,
    additional_charges_note: 'Direct doorstep settlement with zero Needora commission.',
    is_active: true,
    moderation_status: 'published',
  },
  {
    id: '55555555-5555-4555-8555-555555555004',
    slug: 'rapid-plumber-leak-and-tap-repair',
    provider_id: '44444444-4444-4444-8444-444444444003',
    service_name: 'Rapid Plumber — Pipe Leak, Tap & Mixer Repair',
    category: 'Home Services',
    description: 'Quick fix for dripping taps, concealed bathroom leaks, sink blockages, and water motor installation.',
    image_paths: ['/images/catalog/service-plumber-tap.jpg', '/images/catalog/service-plumber-pipes.webp'],
    price_inr: 199,
    additional_charges_note: 'Includes initial visit and minor washer fixes; fittings billed at MRP.',
    is_active: true,
    moderation_status: 'published',
  },
  {
    id: '55555555-5555-4555-8555-555555555005',
    slug: 'full-kitchen-and-home-deep-cleaning',
    provider_id: '44444444-4444-4444-8444-444444444004',
    service_name: 'Eco Kitchen & 2BHK Deep Cleaning Crew',
    category: 'Home Services',
    description: 'Machine floor scrubbing, chimney & hob degreasing, bathroom descaling, and balcony pressure wash.',
    image_paths: ['/images/catalog/service-cleaning-home.jpg', '/images/catalog/service-cleaning-kitchen.jpg'],
    price_inr: 1499,
    additional_charges_note: 'All eco-safe chemicals and equipment carried by our verified team.',
    is_active: true,
    moderation_status: 'published',
  },
  {
    id: '55555555-5555-4555-8555-555555555006',
    slug: 'botanical-glow-facial-salon-at-home',
    provider_id: '44444444-4444-4444-8444-444444444005',
    service_name: 'Botanical Radiance Facial & Hair Spa Session',
    category: 'Beauty & Spa',
    description: '60-minute dermatologist-tested botanical facial with lymphatic massage and nourishing serum therapy.',
    image_paths: ['/images/catalog/service-beauty-salon.jpg', '/images/catalog/service-beauty-serum.jpg'],
    price_inr: 999,
    additional_charges_note: 'Available in-studio at Labbipet or doorstep across Vijayawada & Nidamanuru.',
    is_active: true,
    moderation_status: 'published',
  },
];

export const LOCAL_REELS: LocalReel[] = [
  {
    id: '66666666-6666-4666-8666-666666666001',
    retailer_id: '22222222-2222-4222-8222-222222222001',
    provider_id: null,
    product_id: '33333333-3333-4333-8333-333333333001',
    title: 'Summer Cooling Demo — Daikin 1.5T 5-Star Inverter AC',
    caption: 'Summer Cooling Demo — Daikin 1.5T 5-Star Inverter AC\nLive noise & cooling test at Vijay Digitals Nidamanuru with same-day installation.',
    video_storage_path: '/images/catalog/electronics-daikin-ac.webp',
    thumbnail_storage_path: '/images/catalog/electronics-daikin-ac.webp',
    video_duration_seconds: 12,
    is_active: true,
    moderation_status: 'published',
    created_at: NOW_ISO,
  },
  {
    id: '66666666-6666-4666-8666-666666666002',
    retailer_id: null,
    provider_id: '44444444-4444-4444-8444-444444444001',
    product_id: null,
    title: 'Foam-Jet AC Cleaning Before & After in Nidamanuru',
    caption: 'Foam-Jet AC Cleaning Before & After in Nidamanuru\nWatch how our 360-degree jacket wash restores full cooling in 40 minutes.',
    video_storage_path: '/images/catalog/service-ac-technician.jpg',
    thumbnail_storage_path: '/images/catalog/service-ac-technician.jpg',
    video_duration_seconds: 14,
    is_active: true,
    moderation_status: 'published',
    created_at: NOW_ISO,
  },
  {
    id: '66666666-6666-4666-8666-666666666003',
    retailer_id: '22222222-2222-4222-8222-222222222002',
    provider_id: null,
    product_id: '33333333-3333-4333-8333-333333333004',
    title: 'Morning Organic Farm Unloading at 6 AM',
    caption: 'Morning Organic Farm Unloading at 6 AM\nFresh leafy greens and Guntur spice blends stocked every morning at Sri Lakshmi Mart.',
    video_storage_path: '/images/catalog/grocery-fresh-produce.webp',
    thumbnail_storage_path: '/images/catalog/grocery-fresh-produce.webp',
    video_duration_seconds: 10,
    is_active: true,
    moderation_status: 'published',
    created_at: NOW_ISO,
  },
  {
    id: '66666666-6666-4666-8666-666666666004',
    retailer_id: '22222222-2222-4222-8222-222222222003',
    provider_id: null,
    product_id: '33333333-3333-4333-8333-333333333006',
    title: 'Opening the Saffron Dum Biryani Handi',
    caption: 'Opening the Saffron Dum Biryani Handi\nSteaming hot Andhra Dum Biryani fresh from our kitchen in Ramavarapadu.',
    video_storage_path: '/images/catalog/dining-dum-biryani.webp',
    thumbnail_storage_path: '/images/catalog/dining-dum-biryani.webp',
    video_duration_seconds: 11,
    is_active: true,
    moderation_status: 'published',
    created_at: NOW_ISO,
  },
  {
    id: '66666666-6666-4666-8666-666666666005',
    retailer_id: '22222222-2222-4222-8222-222222222005',
    provider_id: null,
    product_id: '33333333-3333-4333-8333-333333333008',
    title: 'Hand-Weaving Cane Chairs at Godavari Craft',
    caption: 'Hand-Weaving Cane Chairs at Godavari Craft\nBehind the scenes with our Vijayawada woodcraft artisans.',
    video_storage_path: '/images/catalog/homedecor-cane-chair.webp',
    thumbnail_storage_path: '/images/catalog/homedecor-cane-chair.webp',
    video_duration_seconds: 15,
    is_active: true,
    moderation_status: 'published',
    created_at: NOW_ISO,
  },
];

export const LOCAL_EVENTS: LocalEvent[] = [
  {
    id: '77777777-7777-4777-8777-777777777001',
    slug: 'nidamanuru-sunday-organic-farmers-market',
    title: 'Nidamanuru Sunday Organic & Millet Pop-Up Market',
    category: 'Community Market',
    venue: 'Enikepadu Community Courtyard, Nidamanuru',
    city: 'Nidamanuru',
    starts_at: '2026-12-13T07:00:00.000Z',
    ends_at: '2026-12-13T12:30:00.000Z',
    entry_fee_inr: 0,
    description: 'Meet 24 local farmers, artisan pickle makers, and cold-pressed oil mills from Krishna district. Free millet tasting and home-composting workshop.',
    cover_image_url: '/images/catalog/grocery-organic-basket.webp',
    organizer_name: 'Needora Local Guild',
    is_published: true,
  },
  {
    id: '77777777-7777-4777-8777-777777777002',
    slug: 'vijayawada-craft-and-coffee-evening',
    title: 'Vijayawada Handloom, Cane Craft & Filter Coffee Evening',
    category: 'Culture & Design',
    venue: 'Godavari Craft Courtyard, Benz Circle',
    city: 'Vijayawada',
    starts_at: '2026-12-19T16:30:00.000Z',
    ends_at: '2026-12-19T21:00:00.000Z',
    entry_fee_inr: 0,
    description: 'Live Kalamkari block-printing showcase, cane furniture exhibition, and freshly brewed Chikmagalur filter coffee.',
    cover_image_url: '/images/catalog/dining-artisan-coffee.jpg',
    organizer_name: 'Godavari Craft & Kalamkari Studio',
    is_published: true,
  },
  {
    id: '77777777-7777-4777-8777-777777777003',
    slug: 'smart-home-summer-readiness-clinic',
    title: 'Smart Home & AC Efficiency Clinic — Live Q&A',
    category: 'Workshop',
    venue: 'Vijay Digitals Experience Lounge, Nidamanuru',
    city: 'Nidamanuru',
    starts_at: '2026-12-21T11:00:00.000Z',
    ends_at: '2026-12-21T14:00:00.000Z',
    entry_fee_inr: 0,
    description: 'Learn how to cut summer electricity bills by 30% with 5-star inverter ACs, stabilizer sizing, and timely foam-jet servicing.',
    cover_image_url: '/images/catalog/electronics-daikin-ac.webp',
    organizer_name: 'Vijay Digitals & Sai CoolTech',
    is_published: true,
  },
];

export const LOCAL_POSTS: LocalPost[] = [
  {
    id: '88888888-8888-4888-8888-888888888001',
    businessId: '22222222-2222-4222-8222-222222222001',
    businessName: 'Vijay Digitals & Appliances',
    authorName: 'Ramesh Rao',
    content: 'Fresh stock of 2026 Daikin 1.5T 5-Star Inverter ACs just arrived at our Nidamanuru showroom! Zero platform commission + same-day Sai CoolTech installation available.',
    imageUrl: '/images/catalog/electronics-daikin-ac.webp',
    createdAt: NOW_ISO,
    likes: ['guest-1', 'guest-2'],
    comments: [
      { id: 'c-1', text: 'Is stabilizer included with the 1.5T unit?', userName: 'Ananya K.', createdAt: NOW_ISO },
    ],
  },
  {
    id: '88888888-8888-4888-8888-888888888002',
    businessId: '22222222-2222-4222-8222-222222222002',
    businessName: 'Sri Lakshmi Organic & Fresh Mart',
    authorName: 'Lakshmi Devi',
    content: 'Sunday morning farm harvest baskets are open for pre-order! Includes fresh gongura, organic tomatoes, curry leaves, and cold-pressed sesame oil.',
    imageUrl: '/images/catalog/grocery-fresh-produce.webp',
    createdAt: NOW_ISO,
    likes: ['guest-1'],
    comments: [],
  },
  {
    id: '88888888-8888-4888-8888-888888888003',
    businessId: '22222222-2222-4222-8222-222222222003',
    businessName: 'Amaravati Spice Kitchen & Cafe',
    authorName: 'Srinivasulu M.',
    content: 'Weekend special: Handi Dum Biryani family pack with complimentary filter coffee for Needora neighbours picking up in-store at Ramavarapadu.',
    imageUrl: '/images/catalog/dining-dum-biryani.webp',
    createdAt: NOW_ISO,
    likes: ['guest-1', 'guest-2', 'guest-3'],
    comments: [],
  },
];

export const LOCAL_PROMOTIONS = [
  {
    id: '99999999-9999-4999-8999-999999999001',
    title: 'Zero Commission Local Appliance Fest',
    subtitle: 'Up to 25% off Daikin ACs & Sony Bravia TVs with direct showroom pricing.',
    code: 'LOCAL25',
    badge: 'Showroom Direct',
    href: '/products/daikin-1-5-ton-5-star-inverter-ac',
    imageUrl: '/images/catalog/electronics-smart-tv.jpg',
    city: 'Nidamanuru',
  },
  {
    id: '99999999-9999-4999-8999-999999999002',
    title: '₹499 Foam-Jet AC Deep Service',
    subtitle: 'Verified local technicians at your doorstep in 45 mins across Nidamanuru & Vijayawada.',
    code: 'COOL499',
    badge: 'Verified Pro',
    href: '/services/split-ac-foam-jet-servicing-nidamanuru',
    imageUrl: '/images/catalog/service-ac-technician.jpg',
    city: 'Nidamanuru',
  },
  {
    id: '99999999-9999-4999-8999-999999999003',
    title: 'Fresh Dawn Organic Basket — ₹590',
    subtitle: 'Picked at 5 AM from Krishna district farms, delivered plastic-free.',
    code: 'FARMFRESH',
    badge: 'Organic Local',
    href: '/products/nidamanuru-organic-harvest-basket',
    imageUrl: '/images/catalog/grocery-organic-basket.webp',
    city: 'Nidamanuru',
  },
];

export function filterLocalCatalog(opts: { city?: string; q?: string; category?: string }) {
  const city = (opts.city || '').split(',')[0].trim().toLowerCase();
  const q = (opts.q || '').trim().toLowerCase();
  const category = (opts.category || '').trim().toLowerCase();

  // Neighbouring localities (Nidamanuru / Vijayawada / Ramavarapadu) serve each other seamlessly
  const inMetro = (c: string) => {
    if (!city) return true;
    const lc = c.toLowerCase();
    if (lc.includes(city)) return true;
    const metro = ['nidamanuru', 'vijayawada', 'ramavarapadu', 'benz circle', 'patamata', 'labbipet'];
    if (metro.some((m) => city.includes(m))) return metro.some((m) => lc.includes(m));
    return true;
  };

  const retailers = LOCAL_RETAILERS.filter(
    (r) =>
      inMetro(r.city) &&
      (!category || category === 'all' || r.primary_category.toLowerCase().includes(category)) &&
      (!q || [r.business_name, r.primary_category, r.description, r.city, r.address_line].join(' ').toLowerCase().includes(q))
  );

  const products = LOCAL_PRODUCTS.filter((p) => {
    const shop = LOCAL_RETAILERS.find((r) => r.id === p.retailer_id);
    return (
      (!shop || inMetro(shop.city)) &&
      (!category || category === 'all' || p.category.toLowerCase().includes(category) || p.sub_category.toLowerCase().includes(category)) &&
      (!q || [p.product_name, p.brand, p.category, p.sub_category, p.description, shop?.business_name].join(' ').toLowerCase().includes(q))
    );
  });

  const providers = LOCAL_PROVIDERS.filter(
    (pr) =>
      inMetro(pr.city) &&
      (!category || category === 'all' || pr.primary_category.toLowerCase().includes(category)) &&
      (!q || [pr.provider_name, pr.primary_category, pr.description, pr.skills.join(' '), pr.city].join(' ').toLowerCase().includes(q))
  );

  const services = LOCAL_SERVICES.filter((s) => {
    const prov = LOCAL_PROVIDERS.find((pr) => pr.id === s.provider_id);
    return (
      (!prov || inMetro(prov.city)) &&
      (!category || category === 'all' || s.category.toLowerCase().includes(category)) &&
      (!q || [s.service_name, s.category, s.description, prov?.provider_name, prov?.skills.join(' ')].join(' ').toLowerCase().includes(q))
    );
  });

  return {
    categories: LOCAL_CATEGORIES,
    retailers,
    products,
    providers,
    services,
    reels: LOCAL_REELS,
    events: LOCAL_EVENTS,
    reviews: [],
  };
}
