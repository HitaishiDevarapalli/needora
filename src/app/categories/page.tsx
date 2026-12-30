import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { ChevronRight } from 'lucide-react';
import PageHead from '@/components/ui/PageHead';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { SubcategoryIcon } from '@/components/marketplace/SubcategoryRow';
import { categoryIcon } from '@/lib/catalog/categoryGroups';
import { buildAllNeedoraCategories } from '@/lib/catalog/allCategories';

export const dynamic = 'force-dynamic';

export default async function CategoriesPage() {
  const result = await getSupabaseServiceClient()
    ?.from('categories')
    .select('id,name,slug,icon_name,category_type')
    .eq('is_active', true)
    .order('display_order');

  const dbRows =
    result && !result.error && Array.isArray(result.data) ? result.data : [];
  const categories = buildAllNeedoraCategories(dbRows);

  return (
    <div className="min-h-screen bg-white text-[#0C2422] flex flex-col">
      <Header />
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-10">
        <PageHead title="All categories" text="Pick what you need to see businesses near you." />
        <ul className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => (
            <li key={category.slug} className="border-b border-[#E6EEEB]">
              <Link href={`/categories/${category.slug}`} className="flex min-h-[60px] items-center justify-between gap-3 py-2 text-base font-semibold hover:text-[#0B7268]">
                <span className="flex items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#E3F1EC] text-[#0B7268]"><SubcategoryIcon name={category.ownIcon ? category.icon : categoryIcon(category.name)} size={20} /></span>{category.name}</span> <ChevronRight className="h-5 w-5 shrink-0 text-[#546C68]" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </main>
      <Footer />
    </div>
  );
}
