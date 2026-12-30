import BusinessSearch from '@/components/BusinessSearch';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { buildAllNeedoraCategories, resolveCategoryBySlug } from '@/lib/catalog/allCategories';
import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default async function SubcategoryPage({
  params,
}: {
  params: Promise<{ slug: string; subslug: string }>;
}) {
  const { slug, subslug } = await params;
  const database = getSupabaseServiceClient();
  const dbCategories = database
    ? await database.from('categories').select('id,name,slug,icon_name,category_type').eq('is_active', true)
    : null;
  const dbRows = dbCategories && !dbCategories.error && Array.isArray(dbCategories.data) ? dbCategories.data : [];
  const all = buildAllNeedoraCategories(dbRows);
  const resolvedCat = resolveCategoryBySlug(slug, all);
  if (!resolvedCat || !/^[a-z0-9-]+$/.test(subslug.trim().toLowerCase())) notFound();

  const dbSub = database
    ? await database.from('subcategories').select('name').eq('category_id', resolvedCat.id).eq('slug', subslug).maybeSingle()
    : null;
  const knownSub = resolvedCat.subcategories.find((s) => s.slug === subslug.toLowerCase());
  const subTitle =
    dbSub?.data?.name ||
    knownSub?.name ||
    subslug
      .split('-')
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');

  return <BusinessSearch categoryName={resolvedCat.name} subcategory={subslug.toLowerCase()} title={subTitle} />;
}
