import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
export const dynamic = 'force-dynamic';
export default async function CategoriesPage() {
  const result = await getSupabaseServiceClient()?.from('categories').select('id,name,slug,description').eq('is_active', true).order('display_order');
  return <div className="min-h-screen bg-slate-50"><Header /><main className="mx-auto max-w-6xl px-4 py-10"><h1 className="mb-6 text-3xl font-bold">Browse categories</h1>
    {(!result || result.error) && <p role="alert">Unable to load categories. Please try again.</p>}
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{result?.data?.map(category => <Link key={category.id} href={'/categories/' + category.slug} className="rounded-2xl border bg-white p-6"><h2 className="font-bold">{category.name}</h2><p className="mt-2 text-sm text-slate-600">{category.description}</p></Link>)}</div>
  </main><Footer /></div>;
}
