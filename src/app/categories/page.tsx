import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { LOCAL_CATEGORIES } from '@/lib/catalog/localCatalog';

export const dynamic = 'force-dynamic';

export default async function CategoriesPage() {
  const result = await getSupabaseServiceClient()
    ?.from('categories')
    .select('id,name,slug,description')
    .eq('is_active', true)
    .order('display_order');

  const categories =
    result && !result.error && Array.isArray(result.data) && result.data.length > 0
      ? result.data
      : LOCAL_CATEGORIES.map((c) => ({
          id: c.id,
          name: c.name,
          slug: c.slug,
          description: `Explore verified ${c.name.toLowerCase()} businesses and services nearby.`,
        }));

  return (
    <div className="min-h-screen bg-white text-[#2D2116] flex flex-col">
      <Header />
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-10">
        <span className="block text-[11px] font-bold uppercase tracking-[0.2em] text-[#C8792C]">
          CURATED DEPARTMENTS
        </span>
        <h1 className="mt-1 mb-6 font-serif text-3xl font-semibold text-[#2D2116]">
          Browse categories
        </h1>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => (
            <Link
              key={category.id}
              href={`/categories/${category.slug}`}
              className="group rounded-2xl border border-[#584632]/15 bg-white p-6 transition hover:-translate-y-1 hover:border-[#C8792C] hover:bg-[#FAF3E3]/45 shadow-sm"
            >
              <h2 className="font-serif text-lg font-bold text-[#584632] group-hover:text-[#C8792C]">
                {category.name}
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-[#6E5A47]">
                {category.description}
              </p>
            </Link>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
