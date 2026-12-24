import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { buildAllNeedoraCategories } from '@/lib/catalog/allCategories';

export const dynamic = 'force-dynamic';

export default async function CategoriesPage() {
  const result = await getSupabaseServiceClient()
    ?.from('categories')
    .select('id,name,slug,icon_name,category_type,description')
    .eq('is_active', true)
    .order('display_order');

  const dbRows =
    result && !result.error && Array.isArray(result.data) ? result.data : [];
  const categories = buildAllNeedoraCategories(dbRows);

  return (
    <div className="min-h-screen bg-white text-[#2C4643] flex flex-col">
      <Header />
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-10">
        <span className="block text-[11px] font-bold uppercase tracking-[0.2em] text-[#0B7268]">
          CURATED DEPARTMENTS · {categories.length} CATEGORIES
        </span>
        <h1 className="mt-1 mb-6 font-serif text-3xl font-semibold text-[#2C4643]">
          Browse all categories
        </h1>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => (
            <Link
              key={category.slug}
              href={`/categories/${category.slug}`}
              className="group rounded-2xl border border-[#062B2A]/15 bg-white p-6 transition hover:-translate-y-1 hover:border-[#0B7268] hover:bg-[#F5F8F6]/45 shadow-sm flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <h2 className="font-serif text-lg font-bold text-[#062B2A] group-hover:text-[#0B7268]">
                    {category.name}
                  </h2>
                  <span className="rounded-full bg-[#F5F8F6] border border-[#062B2A]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#0B7268]">
                    {category.categoryType}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#546C68]">
                  {category.description}
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-[11px] font-bold text-[#062B2A] group-hover:text-[#0B7268]">
                Explore {category.name} →
              </span>
            </Link>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
