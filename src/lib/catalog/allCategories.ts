import {
  CATEGORIES,
  PRODUCT_CATEGORIES,
  SERVICE_CATEGORIES,
  SHOP_CATEGORIES,
} from '@/lib/catalog/taxonomy';

export interface CanonicalCategoryItem {
  id: string;
  name: string;
  slug: string;
  icon: string;
  /** The admin's own choice of icon. "Store" is the database's default, not a choice. */
  ownIcon?: boolean;
  categoryType: 'shop' | 'product' | 'service';
  description: string;
  subcategories: Array<{ id: string; name: string; slug: string }>;
}

const CORE_CATEGORIES: CanonicalCategoryItem[] = [
  {
    id: 'cat-electronics',
    name: 'Electronics',
    slug: 'electronics',
    icon: 'Tv',
    categoryType: 'product',
    description: 'Smart TVs, ACs, audio, laptops, and authorized showroom dealers nearby.',
    subcategories: [],
  },
  {
    id: 'cat-groceries',
    name: 'Groceries',
    slug: 'groceries',
    icon: 'ShoppingBasket',
    categoryType: 'product',
    description: 'Fresh organic produce, millet staples, spices, and neighbourhood supermarkets.',
    subcategories: [],
  },
  {
    id: 'cat-restaurants',
    name: 'Restaurants',
    slug: 'restaurants',
    icon: 'Utensils',
    categoryType: 'shop',
    description: 'Authentic regional dining, biryani houses, tiffin centres, and artisan cafés.',
    subcategories: [],
  },
  {
    id: 'cat-home-services',
    name: 'Home Services',
    slug: 'home-services',
    icon: 'Wrench',
    categoryType: 'service',
    description: 'Trusted electricians, plumbers, AC technicians, carpenters, and home pros.',
    subcategories: [],
  },
  {
    id: 'cat-pharmacy',
    name: 'Pharmacy',
    slug: 'pharmacy',
    icon: 'Pill',
    categoryType: 'shop',
    description: '24/7 genuine medicines, wellness kits, and verified neighbourhood medical stores.',
    subcategories: [],
  },
  {
    id: 'cat-home-decor',
    name: 'Home Decor',
    slug: 'home-decor',
    icon: 'Armchair',
    categoryType: 'product',
    description: 'Handcrafted teak furniture, brass lamps, interiors, and modular home studios.',
    subcategories: [],
  },
  {
    id: 'cat-fashion',
    name: 'Fashion',
    slug: 'fashion',
    icon: 'Shirt',
    categoryType: 'product',
    description: 'Handloom silk boutiques, ethnic kurtas, tailoring, and local apparel stores.',
    subcategories: [],
  },
  {
    id: 'cat-beauty-spa',
    name: 'Beauty & Spa',
    slug: 'beauty-spa',
    icon: 'Sparkles',
    categoryType: 'service',
    description: 'Salons, bridal makeup studios, Ayurvedic wellness spas, and grooming specialists.',
    subcategories: [],
  },
];

const EXTRA_CATEGORIES: Array<{
  name: string;
  slug: string;
  categoryType: 'shop' | 'product' | 'service';
  description: string;
}> = [
  { name: 'Appliance Repair', slug: 'appliance-repair', categoryType: 'service', description: 'Washing machine, refrigerator, microwave, and RO purifier doorstep technicians.' },
  { name: 'Carpentry & Woodwork', slug: 'carpentry-woodwork', categoryType: 'service', description: 'Custom furniture repairs, door locks, wardrobe hinges, and skilled carpenters.' },
  { name: 'Painters & Waterproofing', slug: 'painters-waterproofing', categoryType: 'service', description: 'Interior texture painting, exterior emulsion, and damp-proof roof sealing.' },
  { name: 'Pest Control', slug: 'pest-control', categoryType: 'service', description: 'Herbal termite, cockroach, and mosquito protection for homes and offices.' },
  { name: 'Solar & Inverter Services', slug: 'solar-inverter-services', categoryType: 'service', description: 'Rooftop solar panels, home UPS, and battery backup maintenance experts.' },
  { name: 'CCTV & Security Systems', slug: 'cctv-security', categoryType: 'service', description: 'HD camera setup, biometric locks, and smart home alarm technicians.' },
  { name: 'Car & Bike Mechanics', slug: 'auto-mechanics', categoryType: 'service', description: 'Doorstep battery jump-start, wheel alignment, servicing garages, and detailing.' },
  { name: 'Event Organisers', slug: 'event-organisers', categoryType: 'service', description: 'Birthday decor, corporate stages, catering, and live photography teams.' },
  { name: 'Pet Shops', slug: 'pet-shops', categoryType: 'shop', description: 'Pet food, grooming salons, accessories, and local veterinary clinics.' },
  { name: 'PG & Hostels', slug: 'pg-hostels', categoryType: 'shop', description: 'Verified student and working-professional accommodations with meals.' },
  { name: 'Gym & Fitness', slug: 'gym', categoryType: 'service', description: 'Strength clubs, yoga studios, Pilates, and certified personal trainers.' },
  { name: 'Driving Schools', slug: 'driving-schools', categoryType: 'service', description: 'Dual-control car & two-wheeler driving instructors with license assistance.' },
];

export function buildAllNeedoraCategories(
  dbRows: Array<Record<string, unknown>> = []
): CanonicalCategoryItem[] {
  const bySlug = new Map<string, CanonicalCategoryItem>();

  const register = (item: CanonicalCategoryItem) => {
    const key = item.slug.trim().toLowerCase();
    if (!key) return;
    if (!bySlug.has(key)) {
      bySlug.set(key, item);
    }
  };

  for (const row of dbRows) {
    const slug = String(row.slug || '').trim().toLowerCase();
    const name = String(row.name || '').trim();
    if (!slug || !name) continue;
    const rawType = String(row.category_type ?? row.categoryType ?? 'shop');
    const categoryType =
      rawType === 'product' || rawType === 'service' ? rawType : 'shop';
    register({
      id: String(row.id || `db-${slug}`),
      name,
      slug,
      icon: String(row.icon_name || row.icon || 'Store'),
      ownIcon: Boolean(row.icon_name || row.icon) && (row.icon_name || row.icon) !== 'Store',
      categoryType,
      description:
        String(row.description || '').trim() ||
        `Explore verified ${name.toLowerCase()} businesses and services nearby.`,
      subcategories: Array.isArray(row.subcategories)
        ? (row.subcategories as Array<{ id: string; name: string; slug: string }>)
        : [],
    });
  }

  for (const core of CORE_CATEGORIES) register(core);

  for (const sc of SERVICE_CATEGORIES) {
    register({
      id: sc.id,
      name: sc.name,
      slug: sc.slug,
      icon: 'Wrench',
      categoryType: 'service',
      description: `Find local ${sc.name.toLowerCase()} professionals and ask for a price.`,
      subcategories: [],
    });
  }

  for (const sh of SHOP_CATEGORIES) {
    register({
      id: sh.id,
      name: sh.name,
      slug: sh.slug,
      icon: 'Store',
      categoryType: 'shop',
      description: `${sh.subtitle} — verified neighbourhood outlets nearby.`,
      subcategories: [],
    });
  }

  for (const pr of PRODUCT_CATEGORIES) {
    register({
      id: pr.id,
      name: pr.name,
      slug: pr.slug,
      icon: 'ShoppingBag',
      categoryType: 'product',
      description: `Shop authentic ${pr.name.toLowerCase()} directly from trusted local stores.`,
      subcategories: [],
    });
  }

  for (const mc of CATEGORIES) {
    const type: 'shop' | 'product' | 'service' = /home-decor/i.test(mc.slug)
      ? 'product'
      : /restaurants|hotels/i.test(mc.slug)
        ? 'shop'
        : 'service';
    register({
      id: mc.id,
      name: mc.name,
      slug: mc.slug,
      icon: mc.iconName || 'LayoutGrid',
      categoryType: type,
      description:
        mc.description ||
        `Explore verified ${mc.name.toLowerCase()} listings nearby.`,
      subcategories: (mc.subcategories || []).map((sub) => ({
        id: sub.id,
        name: sub.name,
        slug: sub.slug,
      })),
    });
  }

  for (const ex of EXTRA_CATEGORIES) {
    register({
      id: `cat-${ex.slug}`,
      name: ex.name,
      slug: ex.slug,
      icon: ex.categoryType === 'service' ? 'Wrench' : 'Store',
      categoryType: ex.categoryType,
      description: ex.description,
      subcategories: [],
    });
  }

  return Array.from(bySlug.values());
}

export function resolveCategoryBySlug(
  slug: string,
  allCategories: CanonicalCategoryItem[]
): CanonicalCategoryItem | null {
  const clean = slug.trim().toLowerCase();
  if (!/^[a-z0-9-]+$/.test(clean)) return null;

  const exact = allCategories.find((c) => c.slug === clean);
  if (exact) return exact;

  // Handle common singular/plural slug variations (e.g. grocery -> groceries, pharmacy -> pharmacies)
  const fuzzy = allCategories.find(
    (c) =>
      c.slug.startsWith(clean) ||
      clean.startsWith(c.slug) ||
      c.slug.replace(/ies$/, 'y') === clean.replace(/ies$/, 'y')
  );
  if (fuzzy) return fuzzy;

  const label = clean
    .split('-')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
  return label
    ? {
        id: `slug-${clean}`,
        name: label,
        slug: clean,
        icon: 'Store',
        categoryType: 'shop',
        description: `Explore verified ${label.toLowerCase()} listings nearby.`,
        subcategories: [],
      }
    : null;
}
