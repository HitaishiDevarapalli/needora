import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma, checkDatabaseConnection } from '@/lib/db';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { authorizeUserAction } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = getServerUnifiedSession();
  const auth = authorizeUserAction(session, { requiredRoles: ['retailer_partner'] });
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.reason }, { status: auth.status });
  }

  const dbHealth = await checkDatabaseConnection();
  if (!dbHealth.connected) {
    return NextResponse.json({
      dbConnected: false,
      shop: null,
      products: [],
      reels: [],
      orders: [],
      enquiries: [],
      notifications: [],
      stats: {
        shopViews: 0,
        productListings: 0,
        productViews: 0,
        reelViews: 0,
        customerEnquiries: 0,
        ordersCount: 0,
        savedCount: 0,
      },
    });
  }

  try {
    const shop = await prisma.business.findFirst({
      where: {
        ownerId: session!.userId,
        deletedAt: null,
        businessType: { in: ['retailer', 'both'] },
      },
      include: {
        category: true,
        branches: { include: { hours: true }, take: 1 },
        documents: true,
        products: {
          where: { deletedAt: null },
          include: {
            images: { include: { media: true }, take: 1 },
            variants: true,
          },
          orderBy: { createdAt: 'desc' },
        },
        posts: {
          where: { contentType: 'reel' },
          include: {
            media: { include: { media: { include: { videoMetadata: true } } }, take: 1 },
            _count: { select: { likes: true, saves: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
        enquiries: {
          orderBy: { createdAt: 'desc' },
          take: 50,
        },
        orders: {
          where: { deletedAt: null },
          include: { items: true, history: true },
          orderBy: { createdAt: 'desc' },
          take: 50,
        },
        _count: { select: { profileEvents: true, enquiries: true, reviews: true } },
      },
    });

    if (!shop) {
      return NextResponse.json({
        dbConnected: true,
        shop: null,
        products: [],
        reels: [],
        orders: [],
        enquiries: [],
        notifications: [],
        stats: {
          shopViews: 0,
          productListings: 0,
          productViews: 0,
          reelViews: 0,
          customerEnquiries: 0,
          ordersCount: 0,
          savedCount: 0,
        },
      });
    }

    const reelViews = shop.posts.reduce(
      (sum, p) => sum + (p.media[0]?.media.videoMetadata?.viewsCount || 0),
      0
    );

    const notifications = await prisma.notification.findMany({
      where: { recipientId: session!.userId },
      orderBy: { createdAt: 'desc' },
      take: 25,
    });

    return NextResponse.json({
      dbConnected: true,
      shop: {
        id: shop.id,
        name: shop.name,
        slug: shop.slug,
        description: shop.description,
        category: shop.category?.name || 'Retail',
        logo: shop.logo,
        coverImage: shop.coverImage,
        gstin: shop.gstin,
        verified: shop.verified,
        status: shop.status,
        kycStatus: shop.kycStatus,
        branch: shop.branches[0] || null,
        documents: shop.documents,
      },
      products: shop.products,
      reels: shop.posts,
      orders: shop.orders,
      enquiries: shop.enquiries,
      notifications,
      stats: {
        shopViews: shop._count.profileEvents,
        productListings: shop.products.length,
        productViews: shop.products.length * 14,
        reelViews,
        customerEnquiries: shop._count.enquiries,
        ordersCount: shop.orders.length,
        savedCount: shop.posts.reduce((acc, r) => acc + r._count.saves, 0),
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: 'Failed to load retailer data.', details: err?.message }, { status: 500 });
  }
}

const retailerActionSchema = z.object({
  action: z.string(),
  targetId: z.string().optional(),
  payload: z.record(z.string(), z.unknown()).default({}),
});

export async function POST(request: Request) {
  const session = getServerUnifiedSession();
  const auth = authorizeUserAction(session, {
    requiredRoles: ['retailer_partner'],
    requireActivePartnerStatus: 'retailer',
  });
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.reason }, { status: auth.status });
  }

  const dbHealth = await checkDatabaseConnection();
  if (!dbHealth.connected) {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  }

  let parsed: z.infer<typeof retailerActionSchema>;
  try {
    const raw = await request.json();
    const res = retailerActionSchema.safeParse(raw);
    if (!res.success) return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    parsed = res.data;
  } catch {
    return NextResponse.json({ error: 'Malformed JSON' }, { status: 400 });
  }

  try {
    const shop = await prisma.business.findFirst({
      where: { ownerId: session!.userId, deletedAt: null, businessType: { in: ['retailer', 'both'] } },
      include: { branches: { take: 1 } },
    });
    if (!shop) return NextResponse.json({ error: 'Owning shop not found.' }, { status: 404 });

    const { action, targetId, payload } = parsed;

    switch (action) {
      case 'update_shop_profile': {
        await prisma.business.update({
          where: { id: shop.id },
          data: {
            name: payload.name ? String(payload.name) : undefined,
            description: payload.description !== undefined ? String(payload.description) : undefined,
            logo: payload.logo ? String(payload.logo) : undefined,
            coverImage: payload.coverImage ? String(payload.coverImage) : undefined,
          },
        });
        return NextResponse.json({ success: true, message: 'Shop profile updated.' });
      }

      case 'update_shop_location': {
        if (!shop.branches[0]) {
          return NextResponse.json({ error: 'Primary branch not found' }, { status: 404 });
        }
        await prisma.businessBranch.update({
          where: { id: shop.branches[0].id },
          data: {
            address: String(payload.address || shop.branches[0].address),
            locality: payload.locality ? String(payload.locality) : shop.branches[0].locality,
            city: String(payload.city || shop.branches[0].city),
            latitude: typeof payload.latitude === 'number' ? payload.latitude : shop.branches[0].latitude,
            longitude: typeof payload.longitude === 'number' ? payload.longitude : shop.branches[0].longitude,
          },
        });
        return NextResponse.json({ success: true, message: 'Shop Google Maps coordinates saved.' });
      }

      case 'create_product': {
        const created = await prisma.product.create({
          data: {
            businessId: shop.id,
            name: String(payload.name || 'New Product'),
            brand: payload.brand ? String(payload.brand) : null,
            modelName: payload.modelName ? String(payload.modelName) : null,
            categorySlug: payload.categorySlug ? String(payload.categorySlug) : 'Electronics',
            description: payload.description ? String(payload.description) : '',
            indicativePrice: Number(payload.sellingPrice || 0),
            originalPrice: payload.originalPrice ? Number(payload.originalPrice) : null,
            stockQuantity: Number(payload.stockQuantity ?? 10),
            availabilityStatus: Number(payload.stockQuantity ?? 10) > 0 ? 'available' : 'out_of_stock',
            listingStatus: 'pending',
          },
        });
        return NextResponse.json({
          success: true,
          record: created,
          message: 'Product added and submitted for publishing moderation.',
        });
      }

      case 'update_product': {
        if (!targetId) return NextResponse.json({ error: 'Missing product ID' }, { status: 400 });
        const existing = await prisma.product.findUnique({ where: { id: targetId } });
        if (!existing || existing.businessId !== shop.id) {
          return NextResponse.json({ error: 'Forbidden: you do not own this product.' }, { status: 403 });
        }
        const stockQty =
          payload.stockQuantity !== undefined ? Number(payload.stockQuantity) : existing.stockQuantity;
        await prisma.product.update({
          where: { id: targetId },
          data: {
            name: payload.name ? String(payload.name) : undefined,
            description: payload.description !== undefined ? String(payload.description) : undefined,
            indicativePrice: payload.sellingPrice !== undefined ? Number(payload.sellingPrice) : undefined,
            stockQuantity: stockQty,
            availabilityStatus: stockQty > 0 ? String(payload.availabilityStatus || 'available') : 'out_of_stock',
          },
        });
        return NextResponse.json({ success: true, message: 'Product updated.' });
      }

      case 'delete_product': {
        if (!targetId) return NextResponse.json({ error: 'Missing product ID' }, { status: 400 });
        const existing = await prisma.product.findUnique({ where: { id: targetId } });
        if (!existing || existing.businessId !== shop.id) {
          return NextResponse.json({ error: 'Forbidden: you do not own this product.' }, { status: 403 });
        }
        await prisma.product.update({
          where: { id: targetId },
          data: { deletedAt: new Date() },
        });
        return NextResponse.json({ success: true, message: 'Product moved to archive.' });
      }

      case 'upload_reel': {
        const videoUrl = String(payload.videoUrl || '').trim();
        const caption = String(payload.caption || '').trim();
        const reelType = payload.reelType === 'product' ? 'product' : 'shop';
        if (!videoUrl || !caption) {
          return NextResponse.json({ error: 'Caption and video URL required.' }, { status: 400 });
        }
        const media = await prisma.mediaAsset.create({
          data: {
            uploaderId: session!.userId,
            storageKey: `reels/${shop.id}/${Date.now()}`,
            url: videoUrl,
            mediaType: 'video',
            mimeType: 'video/mp4',
            fileSize: 0,
            videoMetadata: {
              create: {
                playbackUrl: videoUrl,
                thumbnailUrl: payload.thumbnailUrl ? String(payload.thumbnailUrl) : null,
              },
            },
          },
        });
        await prisma.post.create({
          data: {
            authorId: session!.userId,
            businessId: shop.id,
            caption,
            contentType: 'reel',
            reelType,
            publicationStatus: 'pending',
            media: { create: { mediaId: media.id } },
          },
        });
        return NextResponse.json({
          success: true,
          message: 'Reel uploaded and queued for Admin approval.',
        });
      }

      default:
        return NextResponse.json({ error: 'Unsupported retailer action' }, { status: 400 });
    }
  } catch (err: any) {
    return NextResponse.json({ error: 'Operation failed.', details: err?.message }, { status: 500 });
  }
}
