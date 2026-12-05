import { NextResponse } from 'next/server';
import { prisma, checkDatabaseConnection } from '@/lib/db';
import { revalidateServerAdminSession } from '@/lib/admin/session';
import { AdminModuleId, canAccessModule } from '@/lib/admin/rbac';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const session = await revalidateServerAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized: Admin MFA sign-in required.' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const moduleId = (searchParams.get('module') || 'overview') as AdminModuleId;

  if (!canAccessModule(session.role, moduleId)) {
    return NextResponse.json(
      { error: `Forbidden: Role "${session.role}" cannot access "${moduleId}".` },
      { status: 403 }
    );
  }

  const dbHealth = await checkDatabaseConnection();
  if (!dbHealth.connected) {
    return NextResponse.json({
      dbConnected: false,
      dbError: dbHealth.error || 'Database environment variables (DATABASE_URL / Supabase) are not configured yet.',
      kpis: {
        totalCustomers: 0,
        totalRetailers: 0,
        totalServiceProviders: 0,
        totalShops: 0,
        totalProducts: 0,
        totalReels: 0,
        totalEvents: 0,
        pendingApprovals: 0,
      },
      growthSeries: [],
      popularServiceCategories: [],
      recentRegistrations: [],
      recentActivities: [],
      pendingApprovalsList: [],
      topViewedShops: [],
      topViewedProducts: [],
      customers: [],
      retailers: [],
      providers: [],
      shops: [],
      products: [],
      categories: [],
      reels: [],
      events: [],
      offers: [],
      aiStats: {
        totalConversations: 0,
        totalSearches: 0,
        failedSearchesCount: 0,
        supportedLanguages: ['English', 'Telugu', 'Hindi'],
        modelProvider: 'Configured Server-Side',
      },
      aiConversations: [],
      searchQueries: [],
      matches: [],
      agreements: [],
      locations: [],
      notifications: [],
      reports: [],
      kycQueue: [],
      adminUsers: [],
      auditLogs: [],
      settings: [],
      orders: [],
      enquiries: [],
      retailerApplications: [],
      serviceApplications: [],
      mapPins: [],
    });
  }

  try {
    const [
      usersList,
      businessesList,
      productsList,
      servicesList,
      categoriesList,
      reelsList,
      eventsList,
      offersList,
      reportsList,
      kycDocsList,
      matchesList,
      agreementsList,
      notificationsList,
      auditLogsList,
      aiConvosList,
      searchHistoryList,
      settingsList,
      businessEventsCount,
      ordersList,
      enquiriesList,
    ] = await Promise.all([
      prisma.user.findMany({
        include: {
          profile: true,
          roles: { include: { role: true } },
          _count: { select: { enquiries: true, businesses: true, postSaves: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      prisma.business.findMany({
        include: {
          owner: { select: { id: true, name: true, email: true, phone: true, status: true } },
          category: { select: { id: true, name: true, slug: true } },
          branches: { take: 1 },
          _count: { select: { products: true, services: true, enquiries: true, reviews: true, profileEvents: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      prisma.product.findMany({
        include: {
          business: { select: { id: true, name: true, ownerId: true } },
          images: { include: { media: { select: { url: true } } }, take: 1 },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      prisma.service.findMany({
        include: {
          business: {
            select: {
              id: true,
              name: true,
              verified: true,
              status: true,
              owner: { select: { id: true, name: true, phone: true, email: true } },
              branches: { select: { city: true, locality: true }, take: 1 },
              _count: { select: { reviews: true, enquiries: true } },
            },
          },
          serviceAreas: true,
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      prisma.category.findMany({
        include: { _count: { select: { businesses: true, enquiries: true } } },
        orderBy: { name: 'asc' },
      }),
      prisma.post.findMany({
        where: { contentType: 'reel' },
        include: {
          author: { select: { id: true, name: true } },
          business: { select: { id: true, name: true } },
          media: { include: { media: { include: { videoMetadata: true } } }, take: 1 },
          _count: { select: { likes: true, comments: true, saves: true, reports: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      prisma.localEvent.findMany({
        orderBy: { startDate: 'asc' },
        take: 100,
      }),
      prisma.offer.findMany({
        include: { business: { select: { id: true, name: true } } },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      prisma.report.findMany({
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      prisma.businessVerificationDocument.findMany({
        include: {
          business: {
            select: {
              id: true,
              name: true,
              gstin: true,
              verified: true,
              owner: { select: { name: true, email: true, phone: true } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      prisma.providerMatch.findMany({
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      prisma.serviceAgreement.findMany({
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      prisma.notification.findMany({
        include: {
          recipient: { select: { name: true, email: true } },
          deliveryLogs: true,
        },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      prisma.auditLog.findMany({
        include: { actor: { select: { name: true, email: true } } },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      prisma.aiConversation.findMany({
        include: {
          user: { select: { id: true, name: true } },
          messages: { orderBy: { createdAt: 'desc' }, take: 3 },
          toolEvents: { take: 3 },
        },
        orderBy: { updatedAt: 'desc' },
        take: 50,
      }),
      prisma.searchHistory.findMany({
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      prisma.adminSetting.findMany({
        orderBy: { key: 'asc' },
      }),
      prisma.businessProfileEvent.count(),
      prisma.order.findMany({
        where: { deletedAt: null },
        include: { business: { select: { id: true, name: true } }, items: true },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      prisma.enquiry.findMany({
        include: {
          customer: { select: { name: true, phone: true } },
          business: { select: { name: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
    ]);

    const customers = usersList.filter((u) => {
      const roleNames = u.roles.map((r) => r.role.name.toLowerCase());
      return roleNames.length === 0 || roleNames.includes('customer');
    });

    const retailers = businessesList.filter((b) => b._count.services === 0);
    const pendingKycCount = kycDocsList.filter((d) => d.reviewStatus === 'pending').length;
    const pendingReelsCount = reelsList.filter((r) => r.publicationStatus === 'pending').length;
    const pendingBusinessesCount = businessesList.filter((b) => b.status === 'pending').length;
    const pendingApprovals = pendingKycCount + pendingReelsCount + pendingBusinessesCount;

    // Aggregate growth data strictly from DB timestamps
    const monthBuckets = new Map<string, { month: string; customers: number; retailers: number; providers: number }>();
    const formatMonth = (d: Date) =>
      d.toLocaleString('en-US', { month: 'short', year: '2-digit' });

    for (const u of customers) {
      const m = formatMonth(u.createdAt);
      const bucket = monthBuckets.get(m) || { month: m, customers: 0, retailers: 0, providers: 0 };
      bucket.customers += 1;
      monthBuckets.set(m, bucket);
    }
    for (const b of businessesList) {
      const m = formatMonth(b.createdAt);
      const bucket = monthBuckets.get(m) || { month: m, customers: 0, retailers: 0, providers: 0 };
      bucket.retailers += 1;
      monthBuckets.set(m, bucket);
    }
    for (const s of servicesList) {
      const m = formatMonth(s.createdAt);
      const bucket = monthBuckets.get(m) || { month: m, customers: 0, retailers: 0, providers: 0 };
      bucket.providers += 1;
      monthBuckets.set(m, bucket);
    }

    const growthSeries = Array.from(monthBuckets.values()).slice(-6);

    const popularServiceCategories = categoriesList
      .filter((c) => c.categoryType === 'service' || c._count.enquiries > 0)
      .sort((a, b) => b._count.enquiries - a._count.enquiries)
      .slice(0, 6)
      .map((c) => ({
        name: c.name,
        enquiries: c._count.enquiries,
        businesses: c._count.businesses,
      }));

    // Location & locality aggregations from real business branches
    const branchLocations = await prisma.businessBranch.groupBy({
      by: ['city', 'locality'],
      _count: { id: true },
    });

    const locations = branchLocations.map((loc, idx) => ({
      id: `loc-${idx}`,
      city: loc.city,
      locality: loc.locality || 'Central Area',
      listingCount: loc._count.id,
    }));

    // Admin Users for RBAC module
    const adminUsers = usersList
      .filter((u) =>
        u.roles.some((ur) =>
          ['super_admin', 'administrator', 'admin', 'moderator', 'content_manager', 'verification_manager'].includes(
            ur.role.name.toLowerCase()
          )
        )
      )
      .map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        status: u.status,
        role: u.roles[0]?.role.name || 'admin',
        createdAt: u.createdAt,
      }));

    return NextResponse.json({
      dbConnected: true,
      kpis: {
        totalCustomers: customers.length,
        totalRetailers: retailers.length,
        totalServiceProviders: servicesList.length,
        totalShops: businessesList.length,
        totalProducts: productsList.length,
        totalReels: reelsList.length,
        totalEvents: eventsList.length,
        pendingApprovals,
        totalProfileEvents: businessEventsCount,
      },
      growthSeries,
      popularServiceCategories,
      recentRegistrations: usersList.slice(0, 8).map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone || '—',
        role: u.roles[0]?.role.name || 'customer',
        status: u.status,
        createdAt: u.createdAt,
      })),
      recentActivities: auditLogsList.slice(0, 8).map((log) => ({
        id: log.id,
        action: log.action,
        entityType: log.entityType,
        entityId: log.entityId,
        actor: log.actor?.name || 'System Admin',
        createdAt: log.createdAt,
      })),
      pendingApprovalsList: [
        ...kycDocsList
          .filter((d) => d.reviewStatus === 'pending')
          .map((d) => ({
            id: d.id,
            type: 'KYC Document',
            title: `${d.business.name} (${d.documentType})`,
            submittedAt: d.createdAt,
            module: 'kyc',
          })),
        ...businessesList
          .filter((b) => b.status === 'pending')
          .map((b) => ({
            id: b.id,
            type: 'Shop / Partner',
            title: b.name,
            submittedAt: b.createdAt,
            module: 'retailers',
          })),
        ...reelsList
          .filter((r) => r.publicationStatus === 'pending')
          .map((r) => ({
            id: r.id,
            type: 'Reel Moderation',
            title: r.caption || 'Local Reel Submission',
            submittedAt: r.createdAt,
            module: 'reels-all',
          })),
      ].slice(0, 12),
      topViewedShops: [...businessesList]
        .sort((a, b) => b._count.profileEvents - a._count.profileEvents)
        .slice(0, 5)
        .map((b) => ({
          id: b.id,
          name: b.name,
          category: b.category?.name || 'Local Shop',
          views: b._count.profileEvents,
          enquiries: b._count.enquiries,
          verified: b.verified,
        })),
      topViewedProducts: productsList.slice(0, 5).map((p) => ({
        id: p.id,
        name: p.name,
        shopName: p.business.name,
        price: p.indicativePrice,
        status: p.availabilityStatus,
      })),
      customers: customers.map((c) => ({
        id: c.id,
        name: c.name,
        email: c.email,
        phone: c.phone || '—',
        city: c.profile?.city || '—',
        language: c.profile?.preferredLanguage || 'English',
        status: c.status,
        enquiriesCount: c._count.enquiries,
        savedCount: c._count.postSaves,
        createdAt: c.createdAt,
      })),
      retailers: retailers.map((b) => ({
        id: b.id,
        ownerName: b.owner.name,
        ownerEmail: b.owner.email,
        ownerPhone: b.owner.phone || '—',
        businessName: b.name,
        category: b.category?.name || 'Retail',
        city: b.branches[0]?.city || '—',
        gstin: b.gstin || '—',
        verified: b.verified,
        status: b.status,
        productsCount: b._count.products,
        enquiriesCount: b._count.enquiries,
        createdAt: b.createdAt,
      })),
      providers: servicesList.map((s) => ({
        id: s.id,
        businessId: s.business.id,
        providerName: s.business.owner.name,
        businessName: s.business.name,
        serviceName: s.name,
        category: s.description || 'Service Pro',
        city: s.business.branches[0]?.city || s.serviceAreas[0]?.city || '—',
        locality: s.business.branches[0]?.locality || s.serviceAreas[0]?.locality || '—',
        priceRange: s.priceRange || (s.indicativePrice ? `₹${s.indicativePrice}` : 'Contact'),
        status: s.serviceStatus,
        verified: s.business.verified,
        reviewsCount: s.business._count.reviews,
        enquiriesCount: s.business._count.enquiries,
        createdAt: s.createdAt,
      })),
      shops: businessesList.map((b) => ({
        id: b.id,
        name: b.name,
        slug: b.slug,
        category: b.category?.name || 'General',
        city: b.branches[0]?.city || '—',
        locality: b.branches[0]?.locality || '—',
        verified: b.verified,
        status: b.status,
        coverImage: b.coverImage,
        productsCount: b._count.products,
        enquiriesCount: b._count.enquiries,
        createdAt: b.createdAt,
      })),
      products: productsList.map((p) => ({
        id: p.id,
        name: p.name,
        brand: p.brand || '—',
        modelName: p.modelName || '—',
        category: p.categorySlug || 'General',
        description: p.description || '',
        price: p.indicativePrice,
        currency: p.currency,
        availabilityStatus: p.availabilityStatus,
        listingStatus: p.listingStatus,
        retailerName: p.business.name,
        imageUrl: p.images[0]?.media.url || null,
        createdAt: p.createdAt,
      })),
      categories: categoriesList.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        categoryType: c.categoryType,
        description: c.description || '',
        status: c.status,
        businessesCount: c._count.businesses,
        enquiriesCount: c._count.enquiries,
      })),
      reels: reelsList.map((r) => ({
        id: r.id,
        caption: r.caption || 'Untitled Reel',
        reelType: r.reelType || 'shop',
        publicationStatus: r.publicationStatus,
        authorName: r.author.name,
        businessName: r.business?.name || 'Independent',
        playbackUrl: r.media[0]?.media.videoMetadata?.playbackUrl || r.media[0]?.media.url || '',
        thumbnailUrl: r.media[0]?.media.videoMetadata?.thumbnailUrl || '',
        views: r.media[0]?.media.videoMetadata?.viewsCount || 0,
        likes: r._count.likes,
        comments: r._count.comments,
        reportsCount: r._count.reports,
        createdAt: r.createdAt,
      })),
      events: eventsList,
      offers: offersList.map((o) => ({
        id: o.id,
        title: o.title,
        businessName: o.business.name,
        discountTag: o.discountTag || '',
        publicationStatus: o.publicationStatus,
        startDate: o.startDate,
        endDate: o.endDate,
      })),
      aiStats: {
        totalConversations: aiConvosList.length,
        totalSearches: searchHistoryList.length,
        failedSearchesCount: aiConvosList.filter((c) =>
          c.toolEvents.some((te) => te.executionStatus !== 'success')
        ).length,
        supportedLanguages: ['English', 'Telugu', 'Hindi'],
        modelProvider: 'Server Configured (Keys Hidden)',
      },
      aiConversations: aiConvosList.map((c) => ({
        id: c.id,
        userLabel: c.user ? `${c.user.name.slice(0, 2)}***` : 'Anonymous Guest',
        status: c.status,
        lastMessage: c.messages[0]?.content || '—',
        toolsUsed: c.toolEvents.map((t) => t.toolName),
        updatedAt: c.updatedAt,
      })),
      searchQueries: searchHistoryList.map((q) => ({
        id: q.id,
        query: q.query,
        location: q.location || 'Local',
        createdAt: q.createdAt,
      })),
      matches: matchesList,
      agreements: agreementsList,
      locations,
      notifications: notificationsList.map((n) => ({
        id: n.id,
        title: n.title,
        message: n.message,
        type: n.notificationType,
        recipientName: n.recipient.name,
        isRead: n.isRead,
        channelStatus: n.deliveryLogs[0]?.status || 'delivered',
        createdAt: n.createdAt,
      })),
      reports: reportsList,
      kycQueue: kycDocsList.map((k) => ({
        id: k.id,
        businessId: k.business.id,
        businessName: k.business.name,
        ownerName: k.business.owner.name,
        gstin: k.business.gstin || '—',
        documentType: k.documentType,
        fileUrl: session.role === 'content_manager' ? '[Restricted]' : k.fileUrl,
        reviewStatus: k.reviewStatus,
        reviewNotes: k.reviewNotes || '',
        createdAt: k.createdAt,
      })),
      adminUsers,
      auditLogs: auditLogsList.map((log) => ({
        id: log.id,
        action: log.action,
        entityType: log.entityType,
        entityId: log.entityId,
        actorName: log.actor?.name || 'System Admin',
        actorEmail: log.actor?.email || 'system',
        metadata: log.metadata,
        createdAt: log.createdAt,
      })),
      settings: settingsList,
      orders: ordersList.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        customerName: o.customerName,
        customerPhone: o.customerPhone,
        shopName: o.business.name,
        totalAmount: o.totalAmount,
        itemsCount: o.items.reduce((s, i) => s + i.quantity, 0),
        status: o.status,
        city: o.city,
        createdAt: o.createdAt,
      })),
      enquiries: enquiriesList.map((e) => ({
        id: e.id,
        enquiryRef: e.enquiryRef,
        customerName: e.customer.name,
        customerPhone: e.customer.phone || '—',
        businessName: e.business.name,
        requirement: e.requirement,
        status: e.status,
        createdAt: e.createdAt,
      })),
      retailerApplications: businessesList
        .filter((b) => b.businessType === 'retailer' || b.businessType === 'both')
        .map((b) => ({
          id: b.id,
          businessName: b.name,
          ownerName: b.owner.name,
          ownerEmail: b.owner.email,
          ownerPhone: b.owner.phone || '—',
          city: b.branches[0]?.city || '—',
          address: b.branches[0]?.address || '—',
          latitude: b.branches[0]?.latitude ?? null,
          longitude: b.branches[0]?.longitude ?? null,
          kycStatus: b.kycStatus,
          status: b.status,
          verified: b.verified,
          createdAt: b.createdAt,
        })),
      serviceApplications: businessesList
        .filter((b) => b.businessType === 'service' || b.businessType === 'both')
        .map((b) => ({
          id: b.id,
          providerName: b.name,
          contactPerson: b.owner.name,
          phone: b.owner.phone || '—',
          email: b.owner.email,
          city: b.branches[0]?.city || '—',
          address: b.branches[0]?.address || '—',
          latitude: b.branches[0]?.latitude ?? null,
          longitude: b.branches[0]?.longitude ?? null,
          status: b.status,
          verified: b.verified,
          createdAt: b.createdAt,
        })),
      mapPins: businessesList
        .filter((b) => b.branches[0]?.latitude != null && b.branches[0]?.longitude != null)
        .map((b) => ({
          id: b.id,
          name: b.name,
          businessType: b.businessType,
          category: b.category?.name || 'Local Store',
          city: b.branches[0]?.city || '',
          address: b.branches[0]?.address || '',
          latitude: b.branches[0]!.latitude!,
          longitude: b.branches[0]!.longitude!,
          verified: b.verified,
        })),
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: 'Failed to load dashboard backend data.', details: err?.message },
      { status: 500 }
    );
  }
}
