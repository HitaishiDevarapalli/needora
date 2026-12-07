import BusinessSearch from '@/components/BusinessSearch';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
export const dynamic = 'force-dynamic';
export default async function SubcategoryPage({ params }: { params: Promise<{ slug: string; subslug: string }> }) {
  const { slug, subslug } = await params;
  const database = getSupabaseServiceClient();
  const category = await database?.from('categories').select('id,name').eq('slug', slug).eq('is_active', true).maybeSingle();
  if (category?.error) throw new Error('Unable to load category.');
  if (!category?.data) notFound();
  const subcategory = await database!.from('subcategories').select('name').eq('category_id', category.data.id).eq('slug', subslug).maybeSingle();
  if (subcategory.error) throw new Error('Unable to load subcategory.');
  if (!subcategory.data) notFound();
  return <BusinessSearch categoryName={category.data.name} title={subcategory.data.name} />;
}
