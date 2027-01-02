import { OUR_CATEGORIES } from './ourCategories';
import { categoryKey } from './subcategories';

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
        OUR_CATEGORIES.find((item) => categoryKey(item.name) === categoryKey(name))?.text ||
        `Explore verified ${name.toLowerCase()} businesses and services nearby.`,
      subcategories: Array.isArray(row.subcategories)
        ? (row.subcategories as Array<{ id: string; name: string; slug: string }>)
        : [],
    });
  }

  // Ours are always there, even when the database can't be read, but never twice under two spellings.
  const known = new Set([...bySlug.values()].map((item) => categoryKey(item.name)));
  for (const { slug, name, icon, type, text } of OUR_CATEGORIES) {
    if (!known.has(categoryKey(name))) register({ id: `cat-${slug}`, name, slug, icon, ownIcon: true, categoryType: type, description: text, subcategories: [] });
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
