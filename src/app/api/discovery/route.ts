import { NextResponse } from 'next/server';
import { prisma, checkDatabaseConnection } from '@/lib/db';

export const dynamic = 'force-dynamic';

/**
 * Live customer discovery API returning ONLY approved, verified, published
 * shops, products, service providers, reels, and local events from PostgreSQL.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const cityFilter = (searchParams.get('city') || '').trim();
  const dbHealth = await checkDatabaseConnection();

  if (!dbHealth.connected) {
    return NextResponse.json({
      dbConnected: false,
      shops: [],
      products: [],
      services: [],
      reels: [],
      events: [],
    });
  }

  try {
    const cityWhere = cityFilter
      ? { contains: cityFilter.split(',')[0].trim(), mode: 'insensitive' as const }
      : undefined;

    const [shops, products, services, reels, events] = await Promise.all([
      prisma.business.findMany({
        where: {
          status: 'active',
          verified: true,
          deletedAt: null,
          ...(cityWhere ? { branches: { some: { city: cityWhere } } } : {}),
        },
        include: {
          category: true,
          branches: { include: { hours: true }, take: 1 },
          _count: { select: { reviews: true, products: true } },
        },
        orderBy: { updatedAt: 'desc' },
        take: 40,
      }),
      prisma.product.findMany({
        where: {
          listingStatus: 'published',
          deletedAt: null,
          business: {
            status: 'active',
            verified: true,
            deletedAt: null,
            ...(cityWhere ? { branches: { some: { city: cityWhere } } } : {}),
          },
        },
        include: {
          business: {
            include: { branches: { take: 1 } },
          },
          images: { include: { media: true }, take: 3 },
          variants: true,
        },
        orderBy: { updatedAt: 'desc' },
        take: 50,
      }),
      prisma.service.findMany({
        where: {
          serviceStatus: 'active',
          deletedAt: null,
          business: {
            status: 'active',
            verified: true,
            deletedAt: null,
          },
        },
        include: {
          business: {
            include: {
              owner: { select: { name: true, phone: true } },
              branches: { take: 1 },
              _count: { select: { reviews: true } },
            },
          },
          serviceAreas: true,
        },
        orderBy: { updatedAt: 'desc' },
        take: 40,
      }),
      prisma.post.findMany({
        where: {
          contentType: 'reel',
          publicationStatus: 'published',
          OR: [
            { businessId: null },
            { business: { status: 'active', verified: true, deletedAt: null } },
          ],
        },
        include: {
          business: { select: { id: true, name: true, slug: true } },
          media: { include: { media: { include: { videoMetadata: true } } }, take: 1 },
          _count: { select: { likes: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 30,
      }),
      prisma.localEvent.findMany({
        where: { status: 'published' },
        orderBy: { startDate: 'asc' },
        take: 20,
      }),
    ]);

    return NextResponse.json({
      dbConnected: true,
      shops: shops.map((s) => ({
        id: s.id,
        slug: s.slug,
        name: s.name,
        description: s.description,
        businessType: s.businessType,
        category: s.category?.name || 'Local Store',
        logo: s.logo,
        coverImage: s.coverImage,
        verified: s.verified,
        city: s.branches[0]?.city || '',
        locality: s.branches[0]?.locality || '',
        address: s.branches[0]?.address || '',
        phone: s.branches[0]?.phone || '',
        latitude: s.branches[0]?.latitude ?? null,
        longitude: s.branches[0]?.longitude ?? null,
        hours: s.branches[0]?.hours || [],
        reviewsCount: s._count.reviews,
        productsCount: s._count.products,
      })),
      products: products.map((p) => ({
        id: p.id,
        name: p.name,
        brand: p.brand,
        modelName: p.modelName,
        category: p.categorySlug || 'General',
        description: p.description || '',
        price: p.indicativePrice ?? 0,
        originalPrice: p.originalPrice ?? null,
        stockQuantity: p.stockQuantity,
        availabilityStatus: p.availabilityStatus,
        image: p.images[0]?.media.url || null,
        variants: p.variants,
        shopId: p.business.id,
        shopSlug: p.business.slug,
        shopName: p.business.name,
        shopCity: p.business.branches[0]?.city || '',
        shopAddress: p.business.branches[0]?.address || '',
        latitude: p.business.branches[0]?.latitude ?? null,
        longitude: p.business.branches[0]?.longitude ?? null,
      })),
      services: services.map((sv) => ({
        id: sv.id,
        name: sv.name,
        description: sv.description,
        skills: sv.skills,
        workingHours: sv.workingHours,
        priceRange: sv.priceRange,
        businessId: sv.business.id,
        providerName: sv.business.owner.name,
        businessName: sv.business.name,
        phone: sv.business.owner.phone || sv.business.branches[0]?.phone || '',
        city: sv.business.branches[0]?.city || sv.serviceAreas[0]?.city || '',
        locality: sv.business.branches[0]?.locality || sv.serviceAreas[0]?.locality || '',
        latitude: sv.business.branches[0]?.latitude ?? null,
        longitude: sv.business.branches[0]?.longitude ?? null,
        serviceAreas: sv.serviceAreas,
        reviewsCount: sv.business._count.reviews,
      })),
      reels: reels.map((r) => ({
        id: r.id,
        caption: r.caption || 'Local Reel',
        reelType: r.reelType || 'shop',
        businessName: r.business?.name || 'Local Store',
        businessSlug: r.business?.slug || '',
        playbackUrl: r.media[0]?.media.videoMetadata?.playbackUrl || r.media[0]?.media.url || '',
        thumbnailUrl: r.media[0]?.media.videoMetadata?.thumbnailUrl || '',
        views: r.media[0]?.media.videoMetadata?.viewsCount || 0,
        likes: r._count.likes,
      })),
      events,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: 'Failed to load published discovery data.', details: err?.message },
      { status: 500 }
    );
  }
}
