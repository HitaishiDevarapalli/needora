import { NextResponse } from 'next/server';
import { readCategories } from '../../../../supabase/functions/_shared/directory';
import { readDirectoryEdge } from '@/lib/supabase/directory-edge';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { buildAllNeedoraCategories } from '@/lib/catalog/allCategories';

export const dynamic = 'force-dynamic';

export async function GET() {
  const edge = await readDirectoryEdge('directory-categories', 'categories');
  if (edge && Array.isArray((edge as { categories?: unknown[] }).categories)) {
    return NextResponse.json({
      categories: buildAllNeedoraCategories(
        (edge as { categories: Array<Record<string, unknown>> }).categories
      ),
    });
  }

  const database = getSupabaseServiceClient();
  if (!database) {
    return NextResponse.json({
      categories: buildAllNeedoraCategories([]),
    });
  }
  const data = await readCategories(database);
  return data
    ? NextResponse.json({
        categories: buildAllNeedoraCategories(
          data.categories as Array<Record<string, unknown>>
        ),
      })
    : NextResponse.json({
        categories: buildAllNeedoraCategories([]),
      });
}
