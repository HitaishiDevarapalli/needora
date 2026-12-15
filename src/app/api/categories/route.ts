import { NextResponse } from 'next/server';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { LOCAL_CATEGORIES } from '@/lib/catalog/localCatalog';

export const dynamic = 'force-dynamic';

export async function GET() {
  const database = getSupabaseServiceClient();
  if (!database) {
    return NextResponse.json({
      categories: LOCAL_CATEGORIES.map((category) => ({
        id: category.id,
        name: category.name,
        slug: category.slug,
        icon: category.icon_name,
        categoryType: category.category_type,
        subcategories: [],
      })),
    });
  }
  const [categories, subcategories] = await Promise.all([
    database.from('categories').select('*').eq('is_active', true).order('display_order'),
    database.from('subcategories').select('id, category_id, name, slug').eq('is_active', true).order('display_order'),
  ]);
  if (categories.error || subcategories.error) {
    return NextResponse.json({ error: 'Unable to load categories.' }, { status: 503 });
  }
  return NextResponse.json({ categories: categories.data.map(category => ({
    id: category.id,
    name: category.name,
    slug: category.slug,
    icon: category.icon_name,
    categoryType: category.category_type,
    subcategories: subcategories.data.filter(subcategory => subcategory.category_id === category.id),
  })) });
}
