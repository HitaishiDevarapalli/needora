import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma, checkDatabaseConnection } from '@/lib/db';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { isAdminRole } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

const createOrderSchema = z.object({
  customerName: z.string().min(2),
  customerPhone: z.string().min(8),
  deliveryAddress: z.string().min(4),
  city: z.string().min(2),
  latitude: z.number().nullable().optional(),
  longitude: z.number().nullable().optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        variantId: z.string().optional(),
        variantName: z.string().optional(),
        quantity: z.number().int().positive(),
      })
    )
    .min(1),
});

const patchOrderSchema = z.object({
  orderId: z.string().min(1),
  status: z.enum([
    'accepted',
    'rejected',
    'packed',
    'out_for_delivery',
    'delivered',
    'cancelled',
  ]),
  note: z.string().optional(),
});

export async function GET(request: Request) {
  const session = getServerUnifiedSession();
  if (!session) {
    return NextResponse.json({ error: 'Sign in required to access orders.' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const scope = searchParams.get('scope') || 'customer';
  const dbHealth = await checkDatabaseConnection();

  if (!dbHealth.connected) {
    return NextResponse.json({ dbConnected: false, orders: [] });
  }

  try {
    if (scope === 'admin' && isAdminRole(session.roles)) {
      const orders = await prisma.order.findMany({
        where: { deletedAt: null },
        include: {
          business: { select: { id: true, name: true } },
          items: true,
          history: { orderBy: { createdAt: 'desc' } },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      });
      return NextResponse.json({ dbConnected: true, orders });
    }

    if (scope === 'retailer' && session.roles.includes('retailer_partner')) {
      const orders = await prisma.order.findMany({
        where: {
          deletedAt: null,
          business: { ownerId: session.userId },
        },
        include: {
          items: true,
          history: { orderBy: { createdAt: 'desc' } },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      });
      return NextResponse.json({ dbConnected: true, orders });
    }

    // Customer scope — strictly own orders
    const orders = await prisma.order.findMany({
      where: { customerId: session.userId, deletedAt: null },
      include: {
        business: { select: { id: true, name: true, slug: true } },
        items: true,
        history: { orderBy: { createdAt: 'desc' } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return NextResponse.json({ dbConnected: true, orders });
  } catch (err: any) {
    return NextResponse.json({ error: 'Failed to load orders.', details: err?.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = getServerUnifiedSession();
  if (!session) {
    return NextResponse.json({ error: 'Please sign in before placing an order.' }, { status: 401 });
  }

  let body: z.infer<typeof createOrderSchema>;
  try {
    const raw = await request.json();
    const res = createOrderSchema.safeParse(raw);
    if (!res.success) {
      return NextResponse.json({ error: 'Invalid checkout data.', issues: res.error.issues }, { status: 400 });
    }
    body = res.data;
  } catch {
    return NextResponse.json({ error: 'Malformed JSON' }, { status: 400 });
  }

  const dbHealth = await checkDatabaseConnection();
  if (!dbHealth.connected) {
    return NextResponse.json(
      { error: 'Database connection required to submit verified orders.' },
      { status: 503 }
    );
  }

  try {
    // Atomic stock validation & multi-shop grouping transaction to prevent overselling
    const createdOrders = await prisma.$transaction(async (tx) => {
      const groupedByShop = new Map<
        string,
        Array<{
          productId: string;
          variantId?: string;
          productName: string;
          variantName?: string;
          unitPrice: number;
          quantity: number;
        }>
      >();

      for (const reqItem of body.items) {
        const product = await tx.product.findUnique({
          where: { id: reqItem.productId },
          include: { business: true, variants: true },
        });
        if (
          !product ||
          product.deletedAt ||
          product.listingStatus !== 'published' ||
          !product.business.verified ||
          product.business.status !== 'active'
        ) {
          throw new Error(`Product "${reqItem.productId}" is unavailable.`);
        }

        if (product.stockQuantity < reqItem.quantity) {
          throw new Error(
            `Insufficient stock for "${product.name}". Only ${product.stockQuantity} left.`
          );
        }

        const matchedVariant = reqItem.variantId
          ? product.variants.find((v) => v.id === reqItem.variantId)
          : undefined;
        const unitPrice = (product.indicativePrice || 0) + (matchedVariant?.priceDelta || 0);

        const nextStock = product.stockQuantity - reqItem.quantity;
        await tx.product.update({
          where: { id: product.id },
          data: {
            stockQuantity: nextStock,
            availabilityStatus: nextStock > 0 ? 'available' : 'out_of_stock',
          },
        });

        const list = groupedByShop.get(product.businessId) || [];
        list.push({
          productId: product.id,
          variantId: matchedVariant?.id,
          productName: product.name,
          variantName: matchedVariant?.name || reqItem.variantName,
          unitPrice,
          quantity: reqItem.quantity,
        });
        groupedByShop.set(product.businessId, list);
      }

      const ordersCreated = [];
      for (const [businessId, lineItems] of groupedByShop.entries()) {
        const subtotal = lineItems.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
        const orderNumber = `ORD-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 899)}`;

        const order = await tx.order.create({
          data: {
            orderNumber,
            customerId: session.userId,
            businessId,
            customerName: body.customerName,
            customerPhone: body.customerPhone,
            deliveryAddress: body.deliveryAddress,
            city: body.city,
            latitude: body.latitude ?? null,
            longitude: body.longitude ?? null,
            subtotal,
            totalAmount: subtotal,
            status: 'pending',
            items: { create: lineItems },
            history: {
              create: {
                newStatus: 'pending',
                changedById: session.userId,
                note: 'Order submitted by customer',
              },
            },
          },
          include: { items: true },
        });
        ordersCreated.push(order);
      }

      // Clear customer cart items if present
      const cart = await tx.cart.findUnique({ where: { userId: session.userId } });
      if (cart) {
        await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      }

      return ordersCreated;
    });

    return NextResponse.json({
      success: true,
      orders: createdOrders,
      message: `${createdOrders.length} order(s) confirmed and sent to retailer dashboard.`,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Unable to place order.' },
      { status: 400 }
    );
  }
}

export async function PATCH(request: Request) {
  const session = getServerUnifiedSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: z.infer<typeof patchOrderSchema>;
  try {
    const raw = await request.json();
    const res = patchOrderSchema.safeParse(raw);
    if (!res.success) return NextResponse.json({ error: 'Invalid status update' }, { status: 400 });
    body = res.data;
  } catch {
    return NextResponse.json({ error: 'Malformed JSON' }, { status: 400 });
  }

  const dbHealth = await checkDatabaseConnection();
  if (!dbHealth.connected) {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  }

  try {
    const order = await prisma.order.findUnique({
      where: { id: body.orderId },
      include: { business: true, items: true },
    });
    if (!order || order.deletedAt) {
      return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
    }

    const admin = isAdminRole(session.roles);
    const isCustomerOwner = order.customerId === session.userId;
    const isRetailerOwner = order.business.ownerId === session.userId;

    if (!admin && !isCustomerOwner && !isRetailerOwner) {
      return NextResponse.json({ error: 'Forbidden: access denied for this order.' }, { status: 403 });
    }

    // Enforce customer workflow restriction: customers may only cancel pending/accepted orders
    if (!admin && !isRetailerOwner && body.status !== 'cancelled') {
      return NextResponse.json(
        { error: 'Customers may only submit cancellation requests.' },
        { status: 403 }
      );
    }

    await prisma.$transaction(async (tx) => {
      // Restore stock if order is rejected or cancelled from active state
      if (
        (body.status === 'rejected' || body.status === 'cancelled') &&
        !['rejected', 'cancelled', 'delivered'].includes(order.status)
      ) {
        for (const item of order.items) {
          await tx.product.update({
            where: { id: item.productId },
            data: {
              stockQuantity: { increment: item.quantity },
              availabilityStatus: 'available',
            },
          });
        }
      }

      await tx.order.update({
        where: { id: order.id },
        data: {
          status: body.status,
          ...(body.status === 'cancelled' && body.note ? { cancellationReason: body.note } : {}),
        },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          previousStatus: order.status,
          newStatus: body.status,
          changedById: session.userId,
          note: body.note || `Updated to ${body.status}`,
        },
      });
    });

    return NextResponse.json({ success: true, message: `Order updated to ${body.status}.` });
  } catch (err: any) {
    return NextResponse.json({ error: 'Order update failed.', details: err?.message }, { status: 500 });
  }
}
