import BusinessSearch from '@/components/BusinessSearch';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { buildAllNeedoraCategories, resolveCategoryBySlug } from '@/lib/catalog/allCategories';
import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const db = getSupabaseServiceClient();
  const result = db
    ? await db.from('categories').select('id,name,slug,icon_name,category_type,description').eq('is_active', true)
    : null;
  const dbRows = result && !result.error && Array.isArray(result.data) ? result.data : [];
  const all = buildAllNeedoraCategories(dbRows);
  const resolved = resolveCategoryBySlug(slug, all);
  if (!resolved) notFound();
  return <BusinessSearch categoryName={resolved.name} title={resolved.name} />;
}
