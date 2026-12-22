import { NextRequest, NextResponse } from 'next/server';
import { GET as discovery } from '@/app/api/discovery/route';
import { POST as applyPartner } from '@/app/api/partners/apply/route';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const response = await discovery(request);
  const catalog = await response.json();
  if (!response.ok) return NextResponse.json(catalog, { status: response.status });
  const page = Math.max(1, Number(request.nextUrl.searchParams.get('page')) || 1);
  const limit = Math.max(1, Math.min(100, Number(request.nextUrl.searchParams.get('limit')) || 12));
  const query = (request.nextUrl.searchParams.get('q') || '').toLowerCase();
  const category = (request.nextUrl.searchParams.get('category') || '').toLowerCase();
  const shops = (catalog.previewMode ? [] : catalog.shops || []).filter((shop: Record<string, any>) =>
    (!query || shop.name.toLowerCase().includes(query)) &&
    (!category || category === 'all' || shop.category.toLowerCase().includes(category))
  );
  return NextResponse.json({
    data: shops.slice((page - 1) * limit, page * limit),
    pagination: { total: shops.length, page, limit, totalPages: Math.ceil(shops.length / limit) },
  });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  return applyPartner(new Request(request.url, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...body, type: 'retailer', businessName: body.businessName || body.name }),
  }));
}
