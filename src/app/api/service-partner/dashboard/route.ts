import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma, checkDatabaseConnection } from '@/lib/db';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { authorizeUserAction } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = getServerUnifiedSession();
  const auth = authorizeUserAction(session, { requiredRoles: ['service_partner'] });
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.reason }, { status: auth.status });
  }

  const dbHealth = await checkDatabaseConnection();
  if (!dbHealth.connected) {
    return NextResponse.json({
      dbConnected: false,
      profile: null,
      services: [],
      matches: [],
      agreements: [],
      enquiries: [],
      reels: [],
      reviews: [],
      notifications: [],
      stats: {
        profileViews: 0,
        serviceEnquiries: 0,
        incomingRequirements: 0,
        successfulMatches: 0,
        activeAgreements: 0,
        ratingAverage: 0,
      },
    });
  }

  try {
    const biz = await prisma.business.findFirst({
      where: {
        ownerId: session!.userId,
        deletedAt: null,
        businessType: { in: ['service', 'both'] },
      },
      include: {
        branches: { take: 1 },
        services: { where: { deletedAt: null }, include: { serviceAreas: true } },
        enquiries: { orderBy: { createdAt: 'desc' }, take: 50 },
        reviews: { include: { customer: { select: { name: true } } }, orderBy: { createdAt: 'desc' } },
        posts: {
          where: { contentType: 'reel' },
          include: { media: { include: { media: { include: { videoMetadata: true } } }, take: 1 } },
          orderBy: { createdAt: 'desc' },
        },
        _count: { select: { profileEvents: true, enquiries: true } },
      },
    });

    if (!biz) {
      return NextResponse.json({
        dbConnected: true,
        profile: null,
        services: [],
        matches: [],
        agreements: [],
        enquiries: [],
        reels: [],
        reviews: [],
        notifications: [],
        stats: {
          profileViews: 0,
          serviceEnquiries: 0,
          incomingRequirements: 0,
          successfulMatches: 0,
          activeAgreements: 0,
          ratingAverage: 0,
        },
      });
    }

    const [matches, agreements, notifications] = await Promise.all([
      prisma.providerMatch.findMany({
        where: { OR: [{ matchedProviderId: biz.id }, { matchedProviderId: session!.userId }] },
        orderBy: { createdAt: 'desc' },
        take: 40,
      }),
      prisma.serviceAgreement.findMany({
        where: { OR: [{ providerId: biz.id }, { providerId: session!.userId }] },
        orderBy: { createdAt: 'desc' },
        take: 40,
      }),
      prisma.notification.findMany({
        where: { recipientId: session!.userId },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
    ]);

    const ratingAvg =
      biz.reviews.length > 0
        ? Number((biz.reviews.reduce((s, r) => s + r.rating, 0) / biz.reviews.length).toFixed(1))
        : 0;

    return NextResponse.json({
      dbConnected: true,
      profile: {
        id: biz.id,
        name: biz.name,
        description: biz.description,
        status: biz.status,
        verified: biz.verified,
        branch: biz.branches[0] || null,
      },
      services: biz.services,
      matches,
      agreements,
      enquiries: biz.enquiries,
      reels: biz.posts,
      reviews: biz.reviews,
      notifications,
      stats: {
        profileViews: biz._count.profileEvents,
        serviceEnquiries: biz._count.enquiries,
        incomingRequirements: matches.filter((m) => m.matchStatus === 'pending' || m.matchStatus === 'matched').length,
        successfulMatches: matches.filter((m) => m.matchStatus === 'accepted').length,
        activeAgreements: agreements.filter((a) => a.agreementStatus === 'confirmed').length,
        ratingAverage: ratingAvg,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: 'Failed to load service partner data.', details: err?.message }, { status: 500 });
  }
}

const spActionSchema = z.object({
  action: z.string(),
  targetId: z.string().optional(),
  payload: z.record(z.string(), z.unknown()).default({}),
});

export async function POST(request: Request) {
  const session = getServerUnifiedSession();
  const auth = authorizeUserAction(session, {
    requiredRoles: ['service_partner'],
    requireActivePartnerStatus: 'service',
  });
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.reason }, { status: auth.status });
  }

  const dbHealth = await checkDatabaseConnection();
  if (!dbHealth.connected) {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  }

  let parsed: z.infer<typeof spActionSchema>;
  try {
    const raw = await request.json();
    const res = spActionSchema.safeParse(raw);
    if (!res.success) return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    parsed = res.data;
  } catch {
    return NextResponse.json({ error: 'Malformed JSON' }, { status: 400 });
  }

  try {
    const biz = await prisma.business.findFirst({
      where: { ownerId: session!.userId, deletedAt: null, businessType: { in: ['service', 'both'] } },
      include: { branches: { take: 1 }, services: { take: 1 } },
    });
    if (!biz) return NextResponse.json({ error: 'Service profile not found.' }, { status: 404 });

    const { action, targetId, payload } = parsed;

    switch (action) {
      case 'update_service_profile': {
        await prisma.business.update({
          where: { id: biz.id },
          data: {
            name: payload.name ? String(payload.name) : undefined,
            description: payload.description !== undefined ? String(payload.description) : undefined,
          },
        });
        if (biz.services[0]) {
          await prisma.service.update({
            where: { id: biz.services[0].id },
            data: {
              skills: Array.isArray(payload.skills) ? (payload.skills as string[]) : undefined,
              workingHours: payload.workingHours ? String(payload.workingHours) : undefined,
              serviceStatus: payload.serviceStatus ? String(payload.serviceStatus) : undefined,
            },
          });
        }
        return NextResponse.json({ success: true, message: 'Service profile & skills updated.' });
      }

      case 'update_service_location': {
        if (biz.branches[0]) {
          await prisma.businessBranch.update({
            where: { id: biz.branches[0].id },
            data: {
              address: String(payload.address || biz.branches[0].address),
              city: String(payload.city || biz.branches[0].city),
              latitude: typeof payload.latitude === 'number' ? payload.latitude : biz.branches[0].latitude,
              longitude: typeof payload.longitude === 'number' ? payload.longitude : biz.branches[0].longitude,
            },
          });
        }
        if (biz.services[0] && Array.isArray(payload.localities)) {
          await prisma.serviceArea.deleteMany({ where: { serviceId: biz.services[0].id } });
          await prisma.serviceArea.createMany({
            data: (payload.localities as string[]).map((loc) => ({
              serviceId: biz.services[0].id,
              city: String(payload.city || biz.branches[0]?.city || 'Vijayawada'),
              locality: loc,
            })),
          });
        }
        return NextResponse.json({ success: true, message: 'Service coverage locations updated.' });
      }

      case 'respond_match': {
        if (!targetId) return NextResponse.json({ error: 'Missing match ID' }, { status: 400 });
        const existing = await prisma.providerMatch.findUnique({ where: { id: targetId } });
        if (
          !existing ||
          (existing.matchedProviderId !== biz.id && existing.matchedProviderId !== session!.userId)
        ) {
          return NextResponse.json({ error: 'Forbidden: match belongs to another provider.' }, { status: 403 });
        }
        await prisma.providerMatch.update({
          where: { id: targetId },
          data: { matchStatus: String(payload.matchStatus || 'accepted') },
        });
        return NextResponse.json({ success: true, message: 'Match response saved.' });
      }

      case 'update_agreement_status': {
        if (!targetId) return NextResponse.json({ error: 'Missing agreement ID' }, { status: 400 });
        const existing = await prisma.serviceAgreement.findUnique({ where: { id: targetId } });
        if (
          !existing ||
          (existing.providerId !== biz.id && existing.providerId !== session!.userId)
        ) {
          return NextResponse.json({ error: 'Forbidden: agreement belongs to another provider.' }, { status: 403 });
        }
        await prisma.serviceAgreement.update({
          where: { id: targetId },
          data: {
            agreementStatus: String(payload.agreementStatus || 'confirmed'),
            providerSigned: true,
          },
        });
        return NextResponse.json({ success: true, message: 'Agreement confirmed.' });
      }

      case 'upload_service_reel': {
        const videoUrl = String(payload.videoUrl || '').trim();
        const caption = String(payload.caption || '').trim();
        if (!videoUrl || !caption) {
          return NextResponse.json({ error: 'Caption and video URL required.' }, { status: 400 });
        }
        const media = await prisma.mediaAsset.create({
          data: {
            uploaderId: session!.userId,
            storageKey: `reels/${biz.id}/${Date.now()}`,
            url: videoUrl,
            mediaType: 'video',
            mimeType: 'video/mp4',
            fileSize: 0,
            videoMetadata: { create: { playbackUrl: videoUrl } },
          },
        });
        await prisma.post.create({
          data: {
            authorId: session!.userId,
            businessId: biz.id,
            caption,
            contentType: 'reel',
            reelType: 'service',
            publicationStatus: 'pending',
            media: { create: { mediaId: media.id } },
          },
        });
        return NextResponse.json({ success: true, message: 'Service reel submitted for approval.' });
      }

      default:
        return NextResponse.json({ error: 'Unsupported action' }, { status: 400 });
    }
  } catch (err: any) {
    return NextResponse.json({ error: 'Operation failed.', details: err?.message }, { status: 500 });
  }
}
