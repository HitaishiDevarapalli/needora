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
    <div className="min-h-screen bg-white text-[#334155] flex flex-col">
      <Header />
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-10">
        <span className="block text-[11px] font-bold uppercase tracking-[0.2em] text-[#2563EB]">
          CURATED DEPARTMENTS · {categories.length} CATEGORIES
        </span>
        <h1 className="mt-1 mb-6 font-serif text-3xl font-semibold text-[#334155]">
          Browse all categories
        </h1>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => (
            <Link
              key={category.slug}
              href={`/categories/${category.slug}`}
              className="group rounded-2xl border border-[#0B1830]/15 bg-white p-6 transition hover:-translate-y-1 hover:border-[#2563EB] hover:bg-[#F5F8FC]/45 shadow-sm flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <h2 className="font-serif text-lg font-bold text-[#0B1830] group-hover:text-[#2563EB]">
                    {category.name}
                  </h2>
                  <span className="rounded-full bg-[#F5F8FC] border border-[#0B1830]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#2563EB]">
                    {category.categoryType}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">
                  {category.description}
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-[11px] font-bold text-[#0B1830] group-hover:text-[#2563EB]">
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
