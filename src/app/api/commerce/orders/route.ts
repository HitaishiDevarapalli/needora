import { NextResponse } from 'next/server';
import { POST as createOrders } from '@/app/api/orders/route';

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  const response = await createOrders(new Request(request.url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(request.headers.get('Idempotency-Key') ? { 'Idempotency-Key': request.headers.get('Idempotency-Key')! } : {}) },
    body: JSON.stringify({
      ...body, deliveryAddress: body.deliveryAddress || body.shippingAddress?.addressLine,
      city: body.city || body.shippingAddress?.city,
      items: body.items?.map((item: Record<string, unknown>) => ({
        productId: item.productId || item.id, variantId: item.variantId, quantity: item.quantity,
      })),
    }),
  }));
  const data = await response.json();
  return NextResponse.json({ ...data, order: data.orders?.[0] }, { status: response.status });
}
