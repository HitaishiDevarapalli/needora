import BusinessSearch from '@/components/BusinessSearch';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
export const dynamic = 'force-dynamic';
export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const result = await getSupabaseServiceClient()?.from('categories').select('name').eq('slug', slug).eq('is_active', true).maybeSingle();
  if (result?.error) throw new Error('Unable to load category.');
  if (!result?.data) notFound();
  return <BusinessSearch categoryName={result.data.name} title={result.data.name} />;
}
