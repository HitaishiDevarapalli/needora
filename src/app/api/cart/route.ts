import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma, checkDatabaseConnection } from '@/lib/db';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';

export const dynamic = 'force-dynamic';

const cartMutationSchema = z.object({
  action: z.enum(['add', 'update_qty', 'remove', 'clear']),
  productId: z.string().optional(),
  variantId: z.string().optional(),
  quantity: z.number().int().min(1).max(50).optional(),
  itemId: z.string().optional(),
});

export async function GET() {
  const session = getServerUnifiedSession();
  if (!session) {
    return NextResponse.json({ authenticated: false, items: [] });
  }
  const dbHealth = await checkDatabaseConnection();
  if (!dbHealth.connected) {
    return NextResponse.json({ authenticated: true, dbConnected: false, items: [] });
  }

  try {
    const cart = await prisma.cart.findUnique({
      where: { userId: session.userId },
      include: {
        items: {
          include: {
            product: {
              include: {
                business: { select: { id: true, name: true, slug: true } },
                images: { include: { media: true }, take: 1 },
              },
            },
            variant: true,
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    return NextResponse.json({
      authenticated: true,
      dbConnected: true,
      items: cart?.items || [],
    });
  } catch (err: any) {
    return NextResponse.json({ error: 'Failed to load cart.', details: err?.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = getServerUnifiedSession();
  if (!session) {
    return NextResponse.json({ error: 'Sign in required to manage cart.' }, { status: 401 });
  }
  const dbHealth = await checkDatabaseConnection();
  if (!dbHealth.connected) {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  }

  let body: z.infer<typeof cartMutationSchema>;
  try {
    const raw = await request.json();
    const res = cartMutationSchema.safeParse(raw);
    if (!res.success) return NextResponse.json({ error: 'Invalid cart operation.' }, { status: 400 });
    body = res.data;
  } catch {
    return NextResponse.json({ error: 'Malformed JSON' }, { status: 400 });
  }

  try {
    const cart = await prisma.cart.upsert({
      where: { userId: session.userId },
      create: { userId: session.userId },
      update: {},
    });

    if (body.action === 'clear') {
      await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
      return NextResponse.json({ success: true, message: 'Cart cleared.' });
    }

    if (body.action === 'remove' && body.itemId) {
      const existing = await prisma.cartItem.findUnique({ where: { id: body.itemId } });
      if (!existing || existing.cartId !== cart.id) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
      await prisma.cartItem.delete({ where: { id: body.itemId } });
      return NextResponse.json({ success: true, message: 'Item removed from cart.' });
    }

    if (body.action === 'update_qty' && body.itemId && body.quantity) {
      const existing = await prisma.cartItem.findUnique({
        where: { id: body.itemId },
        include: { product: true },
      });
      if (!existing || existing.cartId !== cart.id) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
      if (existing.product.stockQuantity < body.quantity) {
        return NextResponse.json(
          { error: `Only ${existing.product.stockQuantity} unit(s) available.` },
          { status: 400 }
        );
      }
      await prisma.cartItem.update({
        where: { id: body.itemId },
        data: { quantity: body.quantity },
      });
      return NextResponse.json({ success: true, message: 'Quantity updated.' });
    }

    if (body.action === 'add' && body.productId) {
      const prod = await prisma.product.findUnique({ where: { id: body.productId } });
      if (!prod || prod.deletedAt || prod.listingStatus !== 'published') {
        return NextResponse.json({ error: 'Product unavailable.' }, { status: 404 });
      }
      const qty = body.quantity || 1;
      if (prod.stockQuantity < qty) {
        return NextResponse.json({ error: 'Insufficient stock.' }, { status: 400 });
      }

      const existing = await prisma.cartItem.findFirst({
        where: {
          cartId: cart.id,
          productId: body.productId,
          variantId: body.variantId || null,
        },
      });

      if (existing) {
        const nextQty = existing.quantity + qty;
        if (prod.stockQuantity < nextQty) {
          return NextResponse.json({ error: 'Exceeds available stock.' }, { status: 400 });
        }
        await prisma.cartItem.update({
          where: { id: existing.id },
          data: { quantity: nextQty },
        });
      } else {
        await prisma.cartItem.create({
          data: {
            cartId: cart.id,
            productId: body.productId,
            variantId: body.variantId || null,
            quantity: qty,
          },
        });
      }
      return NextResponse.json({ success: true, message: `Added "${prod.name}" to cart.` });
    }

    return NextResponse.json({ error: 'Invalid cart request' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: 'Cart error.', details: err?.message }, { status: 500 });
  }
}
