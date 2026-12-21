import { NextResponse } from 'next/server';
import { getServerAdminSession } from '@/lib/admin/session';
import { canAccessModule, type AdminModuleId } from '@/lib/admin/rbac';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { mapProduct, mapReel } from '@/lib/supabase/catalog';
import {
  LOCAL_CATEGORIES,
  LOCAL_EVENTS,
  LOCAL_PRODUCTS,
  LOCAL_PROMOTIONS,
  LOCAL_PROVIDERS,
  LOCAL_REELS,
  LOCAL_RETAILERS,
} from '@/lib/catalog/localCatalog';
import { getPreviewEnquiries, getPreviewOrders } from '@/lib/catalog/previewStore';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const database = getSupabaseServiceClient();
  if (!database) {
    const nowIso = new Date().toISOString();
    const retailers = LOCAL_RETAILERS.map((r, idx) => ({
      id: r.id,
      businessId: r.id,
      businessName: r.business_name,
      name: r.business_name,
      ownerName: r.business_name,
      ownerEmail: `partner${idx + 1}@needora.in`,
      ownerPhone: r.contact_phone,
      email: `partner${idx + 1}@needora.in`,
      address: r.address_line,
      category: r.primary_category,
      city: r.city,
      gstin: `37AABCN482${idx}D1Z5`,
      verified: true,
      status: 'active',
      kycStatus: 'approved',
      documentType: 'Retailer KYC',
      kycDocumentPath: r.cover_image_url,
      documentUrl: r.cover_image_url,
      productsCount: LOCAL_PRODUCTS.filter((p) => p.retailer_id === r.id).length,
      enquiriesCount: 2,
      latitude: r.latitude,
      longitude: r.longitude,
      createdAt: nowIso,
    }));
    const providers = LOCAL_PROVIDERS.map((p, idx) => ({
      id: p.id,
      businessId: p.id,
      providerName: p.provider_name,
      businessName: p.provider_name,
      serviceName: p.skills[0] || p.primary_category,
      contactPerson: p.provider_name,
      address: p.workshop_address,
      locality: p.service_localities[0] || p.city,
      category: p.primary_category,
      city: p.city,
      phone: p.contact_phone,
      email: `service${idx + 1}@needora.in`,
      verified: true,
      status: 'active',
      kycStatus: 'active',
      kycDocumentPath: p.profile_image_url,
      documentUrl: p.profile_image_url,
      reviewsCount: 12,
      enquiriesCount: 4,
      latitude: p.latitude,
      longitude: p.longitude,
      createdAt: nowIso,
    }));
    const products = LOCAL_PRODUCTS.map((row) => ({
      ...mapProduct(row),
      price: Number(row.base_price),
      listingStatus: 'published',
      retailerName: LOCAL_RETAILERS.find((r) => r.id === row.retailer_id)?.business_name || 'Local Store',
    }));
    const reels = LOCAL_REELS.map((row, idx) => ({
      ...mapReel(row),
      playbackUrl: row.video_storage_path,
      thumbnailUrl: row.thumbnail_storage_path,
      likes: 42 + idx * 17,
      businessName:
        LOCAL_RETAILERS.find((r) => r.id === row.retailer_id)?.business_name ||
        LOCAL_PROVIDERS.find((p) => p.id === row.provider_id)?.provider_name ||
        'Needora Partner',
    }));
    const orders = getPreviewOrders().map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      status: o.orderStatus,
      customerName: o.customerName,
      customerPhone: o.customerPhone,
      shopName: o.retailerName,
      totalAmount: o.totalAmount,
      city: o.city,
      createdAt: o.createdAt,
    }));
    const enquiries = getPreviewEnquiries();
    const customers = [
      {
        id: 'cust-preview-1',
        name: 'Ananya Reddy',
        email: 'ananya@needora.in',
        phone: '+91 98660 11223',
        language: 'en',
        role: 'Customer',
        status: 'active',
        enquiriesCount: enquiries.length,
        createdAt: nowIso,
      },
      {
        id: 'cust-preview-2',
        name: 'Vijay Kumar',
        email: 'vijay@vijaydigitals.in',
        phone: '+91 98660 11410',
        language: 'te',
        role: 'Retailer Partner',
        status: 'active',
        enquiriesCount: 3,
        createdAt: nowIso,
      },
      {
        id: 'cust-preview-3',
        name: 'Raju Cooling Tech',
        email: 'coolair@needora.in',
        phone: '+91 98660 44110',
        language: 'en',
        role: 'Service Partner',
        status: 'active',
        enquiriesCount: 5,
        createdAt: nowIso,
      },
    ];
    return NextResponse.json({
      dbConnected: true,
      previewMode: true,
      kpis: {
        totalCustomers: customers.length,
        totalRetailers: retailers.length,
        totalServiceProviders: providers.length,
        totalShops: retailers.length,
        totalProducts: products.length,
        totalReels: reels.length,
        totalEvents: LOCAL_EVENTS.length,
        pendingApprovals: 0,
      },
      customers,
      retailers,
      providers,
      shops: retailers,
      retailerApplications: retailers,
      serviceApplications: providers,
      products,
      categories: LOCAL_CATEGORIES.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        categoryType: c.category_type,
        status: 'active',
      })),
      reels,
      kycQueue: retailers.slice(0, 2).map((r) => ({
        id: r.id,
        businessId: r.id,
        businessName: r.businessName,
        ownerName: r.ownerName,
        gstin: r.gstin,
        fileUrl: r.documentUrl,
        documentType: r.documentType,
        reviewStatus: 'verified',
        reviewNotes: 'Approved for Nidamanuru launch',
        createdAt: r.createdAt,
      })),
      pendingApprovalsList: [],
      recentRegistrations: customers,
      events: LOCAL_EVENTS.map((e) => ({
        ...e,
        startDate: e.starts_at,
        endDate: e.ends_at,
        bannerUrl: e.cover_image_url,
        status: 'published',
      })),
      offers: LOCAL_PROMOTIONS.map((o) => ({
        ...o,
        publicationStatus: 'active',
        endDate: '2026-12-31T23:59:59.000Z',
      })),
      reports: [],
      matches: [],
      agreements: [],
      notifications: [
        {
          id: 'adm-notif-1',
          title: 'Needora Hyperlocal Network Live',
          message: `${retailers.length} verified shops and ${providers.length} service partners active across Nidamanuru & Vijayawada.`,
          isRead: false,
          createdAt: new Date().toISOString(),
        },
      ],
      auditLogs: [
        {
          id: 'audit-1',
          action: 'workspace_initialized',
          entityType: 'platform',
          entityId: 'needora-v1',
          metadata: { region: 'Nidamanuru, Andhra Pradesh' },
          createdAt: new Date().toISOString(),
        },
      ],
      adminUsers: [
        {
          id: '00000000-0000-4000-8000-000000000001',
          name: 'Needora Admin',
          email: 'admin@needora.in',
          role: 'super_admin',
          status: 'active',
          createdAt: new Date().toISOString(),
        },
      ],
      aiStats: { totalConversations: 14, totalSearches: 62 },
      aiConversations: [],
      searchQueries: [],
      settings: [
        { id: 'set-1', key: 'operating_region', value: 'Nidamanuru, Vijayawada & Ramavarapadu' },
        { id: 'set-2', key: 'platform_commission_inr', value: '0' },
      ],
      orders,
      enquiries,
      supportTickets: [],
      offlineSales: [],
      mapPins: [...retailers, ...providers].map((row) => ({ ...row, name: row.businessName })),
      growthSeries: [],
      popularServiceCategories: [],
      recentActivities: [],
      topViewedShops: [],
      topViewedProducts: [],
      locations: [],
      truncated: false,
    });
  }
  const session = await getServerAdminSession();
  if (!session) return NextResponse.json({ error: 'Admin sign-in required.' }, { status: 401 });
  const moduleId = (new URL(request.url).searchParams.get('module') || 'overview') as AdminModuleId;
  if (!canAccessModule(session.role, moduleId)) return NextResponse.json({ error: 'Module access denied.' }, { status: 403 });
  const tables = [
    'customers', 'retailer_profiles', 'service_provider_profiles', 'products', 'services', 'categories',
    'product_reels', 'events', 'coupons_offers', 'platform_reports_complaints', 'provider_leads',
    'service_matching_agreements', 'notifications', 'admin_audit_logs', 'conversations',
    'customer_searches', 'flagged_content', 'platform_settings', 'orders', 'customer_enquiries', 'admin_users',
    'support_tickets', 'pos_sales_imports', 'messages', 'website_visit_events',
  ];
  const results = await Promise.all(tables.map(table => database.from(table).select('*', { count: 'exact' }).limit(1000)));
  if (results.some(result => result.error)) return NextResponse.json({ error: 'Unable to load admin records.' }, { status: 503 });
  const rows: Record<string, Record<string, any>[]> = {};
  const counts: Record<string, number> = {};
  results.forEach((result, index) => {
    const sorted = [...(result.data || [])].sort((a, b) => {
      const ta = a.created_at ? new Date(a.created_at).getTime() : 0;
      const tb = b.created_at ? new Date(b.created_at).getTime() : 0;
      return tb - ta;
    });
    rows[tables[index]] = sorted;
    counts[tables[index]] = result.count || 0;
  });
  const countFor = (table: string, field: string, id: string) => rows[table].filter(row => row[field] === id).length;
  const customers = rows.customers.map(row => ({
    id: row.id, name: row.full_name, email: row.email, phone: row.mobile_number,
    language: row.preferred_language,
    role: rows.retailer_profiles.some(r => r.customer_id === row.id) ? 'Retailer Partner'
      : rows.service_provider_profiles.some(p => p.customer_id === row.id) ? 'Service Partner'
      : rows.admin_users.some(a => a.user_id === row.id) ? 'Admin'
      : 'Customer',
    status: row.is_deleted ? 'deleted' : row.is_active ? 'active' : 'suspended',
    enquiriesCount: countFor('customer_enquiries', 'customer_id', row.id), createdAt: row.created_at,
  }));
  const privateDocument = (path: string | null) =>
    canAccessModule(session.role, 'kyc') && path && !/^https?:/i.test(path)
      ? '/api/media/document?path=' + encodeURIComponent(path)
      : path && /^https?:/i.test(path)
        ? path
        : null;
  const retailers = rows.retailer_profiles.map(row => ({
    id: row.id, businessId: row.id, businessName: row.business_name, name: row.business_name,
    ownerName: row.legal_name || customers.find(customer => customer.id === row.customer_id)?.name || '',
    ownerEmail: row.contact_email, ownerPhone: row.contact_phone, email: row.contact_email,
    address: row.address_line || '', category: row.primary_category, city: row.city, gstin: row.gstin,
    verified: row.kyc_status === 'approved', status: row.is_active ? row.kyc_status === 'approved' ? 'active' : row.kyc_status : 'suspended',
    kycStatus: row.kyc_status, documentType: row.trade_license_number || 'Retailer KYC',
    kycDocumentPath: row.kyc_document_path || null,
    documentUrl: privateDocument(row.kyc_document_path),
    productsCount: countFor('products', 'retailer_id', row.id),
    enquiriesCount: countFor('customer_enquiries', 'target_merchant_id', row.id),
    latitude: row.latitude, longitude: row.longitude, createdAt: row.created_at,
  }));
  const providers = rows.service_provider_profiles.map(row => ({
    id: row.id, businessId: row.id, providerName: row.provider_name, businessName: row.provider_name,
    serviceName: row.skills?.[0] || row.primary_category || 'Local Service',
    contactPerson: customers.find(customer => customer.id === row.customer_id)?.name || row.provider_name,
    address: row.workshop_address || row.locality || '',
    locality: row.locality || row.city || '',
    category: row.primary_category, city: row.city, phone: row.contact_phone, email: row.contact_email,
    verified: row.approval_status === 'active', status: row.approval_status,
    kycStatus: row.approval_status, kycDocumentPath: row.kyc_document_path || null,
    documentUrl: privateDocument(row.kyc_document_path),
    reviewsCount: 0, enquiriesCount: 0,
    latitude: row.latitude, longitude: row.longitude, createdAt: row.created_at,
  }));
  const kycQueue = [
    ...rows.retailer_profiles.filter(row=>row.kyc_document_path).map(row=>({id:row.id,businessId:row.id,businessName:row.business_name,ownerName:row.legal_name||customers.find(customer=>customer.id===row.customer_id)?.name||'',gstin:row.gstin,fileUrl:privateDocument(row.kyc_document_path),documentType:row.trade_license_number||'Retailer KYC',reviewStatus:row.kyc_status==='approved'?'verified':row.kyc_status,reviewNotes:row.kyc_rejection_reason,createdAt:row.created_at})),
    ...rows.service_provider_profiles.filter(row=>row.kyc_document_path).map(row=>({id:row.id,businessId:row.id,businessName:row.provider_name,ownerName:customers.find(customer=>customer.id===row.customer_id)?.name||'',gstin:'',fileUrl:privateDocument(row.kyc_document_path),documentType:'Service provider KYC',reviewStatus:row.approval_status==='active'?'verified':row.approval_status==='under_review'?'pending':row.approval_status,reviewNotes:row.review_notes,createdAt:row.created_at})),
  ];
  const reels = rows.product_reels.map(row => ({
    ...mapReel(row), playbackUrl: row.video_storage_path, thumbnailUrl: row.thumbnail_storage_path,
    likes: row.likes_count,
    businessName: retailers.find(retailer => retailer.id === row.retailer_id)?.businessName ||
      providers.find(provider => provider.id === row.provider_id)?.providerName,
  }));
  const pending = [
    ...retailers.filter(row => ['pending', 'requires_reupload'].includes(row.kycStatus)).map(row => ({ id: row.id, title: row.businessName, type: 'Retailer', module: 'retailer-applications', submittedAt: row.createdAt })),
    ...providers.filter(row => ['pending', 'under_review'].includes(row.status)).map(row => ({ id: row.id, title: row.providerName, type: 'Service Partner', module: 'service-applications', submittedAt: row.createdAt })),
    ...reels.filter(row => row.publicationStatus === 'pending').map(row => ({ id: row.id, title: row.caption, type: 'Reel', module: 'reels-all', submittedAt: row.createdAt })),
  ];
  const orders = rows.orders.map(row => ({
    id: row.id, orderNumber: row.order_number, status: row.order_status,
    customerName: row.shipping_address?.customerName || customers.find(customer => customer.id === row.customer_id)?.name,
    customerPhone: row.shipping_address?.customerPhone,
    shopName: retailers.find(retailer => retailer.id === row.retailer_id)?.businessName,
    totalAmount: Number(row.total_inr), city: row.shipping_address?.city, createdAt: row.created_at,
  }));
  const enquiries = rows.customer_enquiries.map(row => ({
    id: row.id, enquiryRef: row.id, requirement: row.enquiry_message, status: row.status,
    customerName: customers.find(customer => customer.id === row.customer_id)?.name,
    customerPhone: customers.find(customer => customer.id === row.customer_id)?.phone,
    businessName: retailers.find(retailer => retailer.id === row.target_merchant_id)?.businessName ||
      providers.find(provider => provider.id === row.target_merchant_id)?.providerName, createdAt: row.created_at,
  }));
  const visitEvents = rows.website_visit_events || [];
  const now = new Date();
  const todayKey = now.toISOString().slice(0, 10);
  const todayEvents = visitEvents.filter(row => String(row.visited_at || '').slice(0, 10) === todayKey);
  const weekStart = new Date(now);
  weekStart.setUTCDate(now.getUTCDate() - 7);
  const monthStart = new Date(now);
  monthStart.setUTCDate(now.getUTCDate() - 30);
  const activeCutoff = new Date(now.getTime() - 5 * 60 * 1000);
  const weekEvents = visitEvents.filter(row => new Date(row.visited_at).getTime() >= weekStart.getTime());
  const monthEvents = visitEvents.filter(row => new Date(row.visited_at).getTime() >= monthStart.getTime());
  const activeEvents = visitEvents.filter(row => new Date(row.visited_at).getTime() >= activeCutoff.getTime());
  const dailyMap = new Map<string, { date: string; visitors: number; views: number }>();
  visitEvents.forEach(row => {
    const date = String(row.visited_at || '').slice(0, 10);
    if (!date) return;
    const entry = dailyMap.get(date) || { date, visitors: 0, views: 0 };
    entry.views += 1;
    dailyMap.set(date, entry);
  });
  const dailyVisitors = new Map<string, Set<string>>();
  visitEvents.forEach(row => {
    const date = String(row.visited_at || '').slice(0, 10);
    if (!date) return;
    const set = dailyVisitors.get(date) || new Set<string>();
    set.add(row.visitor_hash);
    dailyVisitors.set(date, set);
  });
  const visitorAnalytics = {
    totalVisitors: new Set(visitEvents.map(row => row.visitor_hash)).size,
    todayVisitors: new Set(todayEvents.map(row => row.visitor_hash)).size,
    uniqueVisitors: new Set(visitEvents.map(row => row.visitor_hash)).size,
    weeklyVisitors: new Set(weekEvents.map(row => row.visitor_hash)).size,
    monthlyVisitors: new Set(monthEvents.map(row => row.visitor_hash)).size,
    activeVisitors: new Set(activeEvents.map(row => row.session_hash)).size,
    pageViews: visitEvents.length,
    daily: Array.from(dailyMap.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(entry => ({ ...entry, visitors: dailyVisitors.get(entry.date)?.size || 0 })),
    topPages: Array.from(
      visitEvents.reduce((map: Map<string, number>, row: Record<string, any>) => {
        const key = row.pathname || '/';
        map.set(key, (map.get(key) || 0) + 1);
        return map;
      }, new Map<string, number>())
    ).map(([path, views]) => ({ path, views })).sort((a, b) => b.views - a.views).slice(0, 10),
  };
  const payload: Record<string, any> = {
    dbConnected: true,
    kpis: {
      totalCustomers: counts.customers, totalRetailers: counts.retailer_profiles,
      totalServiceProviders: counts.service_provider_profiles, totalShops: counts.retailer_profiles,
      totalProducts: counts.products, totalReels: counts.product_reels, totalEvents: counts.events,
      pendingApprovals: pending.length,
    },
    customers, retailers, providers, shops: retailers, retailerApplications: retailers, serviceApplications: providers,
    products: rows.products.map(row => ({ ...mapProduct(row), price: Number(row.base_price),
      listingStatus: row.moderation_status, retailerName: retailers.find(retailer => retailer.id === row.retailer_id)?.businessName })),
    categories: rows.categories.map(row => ({ id: row.id, name: row.name, slug: row.slug,
      categoryType: row.category_type, status: row.is_active ? 'active' : 'inactive' })),
    reels, kycQueue, pendingApprovalsList: pending, recentRegistrations: customers.slice(0, 8),
    events: rows.events.map(row => ({ ...row, startDate: row.starts_at, endDate: row.ends_at, bannerUrl: row.banner_url, status: row.is_published ? 'published' : 'draft' })),
    offers: rows.coupons_offers.map(row => ({ ...row, publicationStatus: row.is_active ? 'active' : 'inactive', endDate: row.valid_until })),
    reports:[...rows.platform_reports_complaints.map(row=>({...row,targetType:row.item_type,reason:row.complaint_details||row.issue_type,status:row.status==='solved'?'actioned':row.status==='dismissed'?'dismissed':'pending',createdAt:row.created_at})),...rows.flagged_content.map(row=>({...row,targetType:row.item_type,reason:row.report_reason,status:row.admin_action==='pending'?'pending':row.admin_note?.startsWith('Dismissed')?'dismissed':'actioned',createdAt:row.created_at}))],
    matches: rows.provider_leads.map(row => ({ ...row, matchStatus: row.status })),
    agreements: rows.service_matching_agreements.map(row => ({ ...row, agreementStatus: row.agreement_status })),
    notifications: rows.notifications.map(row => ({ ...row, isRead: row.is_read, createdAt: row.created_at })),
    auditLogs: rows.admin_audit_logs.map(row => ({ id: row.id, action: row.action_done, entityType: row.item_type,
      entityId: row.item_id, metadata: row.change_details, createdAt: row.created_at })),
    adminUsers: rows.admin_users.map(row => ({ id: row.user_id, name: row.full_name, email: row.corporate_email,
      role: row.role_key, status: row.is_active ? 'active' : 'suspended', createdAt: row.created_at })),
    aiStats: { totalConversations: counts.conversations, totalSearches: counts.customer_searches },
    aiConversations: rows.conversations.map(row => {
      const conversationMessages = rows.messages
        .filter(message => message.conversation_id === row.id)
        .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
      const latest = conversationMessages.at(-1);
      const customer = customers.find(candidate => candidate.id === row.customer_id);
      return {
        id: row.id,
        title: row.title,
        status: row.is_deleted ? 'deleted' : 'active',
        userLabel: customer ? `Customer ${String(customer.id).slice(0, 8)}…` : `Customer ${String(row.customer_id).slice(0, 8)}…`,
        lastMessage: latest?.message_text || '',
        toolsUsed: [],
        messageCount: conversationMessages.length,
        messages: conversationMessages.map(message => ({
          id: message.id,
          sender: message.sender_type === 'dora_ai' ? 'Dora AI' : 'Customer',
          text: message.message_text,
          createdAt: message.created_at,
        })),
        updatedAt: row.updated_at,
      };
    }),
    searchQueries: rows.customer_searches, settings: rows.platform_settings.map(row => ({ id: row.id, key: row.setting_name, value: row.setting_value })),
    orders, enquiries,
    supportTickets: (rows.support_tickets || []).map((row: any) => {
      const cust = customers.find((c) => c.id === row.customer_id);
      return {
        id: row.id,
        customerId: row.customer_id,
        customerName: cust?.name || 'Customer',
        customerEmail: cust?.email || '',
        customerPhone: cust?.phone || '',
        subject: row.subject,
        description: row.description,
        status: row.status || 'open',
        adminResolutionNotes: row.admin_resolution_notes || '',
        createdAt: row.created_at,
      };
    }),
    offlineSales: (rows.pos_sales_imports || []).map((row: any) => ({
      id: row.id,
      retailerId: row.retailer_id,
      shopName: retailers.find((r) => r.id === row.retailer_id)?.businessName || 'Local Store',
      customerName: row.customer_name,
      customerMobileHash: row.customer_mobile_hash,
      productCategory: row.product_category,
      brandModel: row.brand_model,
      invoiceNumber: row.invoice_number,
      purchaseDate: row.purchase_date,
      warrantyMonths: row.warranty_months,
      createdAt: row.created_at,
    })),
    mapPins: [...retailers, ...providers].map(row => ({ ...row, name: row.businessName })),
    visitorAnalytics,
    growthSeries: [], popularServiceCategories: [], recentActivities: [], topViewedShops: [], topViewedProducts: [], locations: [],
    truncated: results.some(result => (result.count || 0) > 1000),
  };
  const fieldModules: Record<string, AdminModuleId> = {
    customers:'customers',retailers:'retailers',providers:'providers',shops:'shops',retailerApplications:'retailer-applications',serviceApplications:'service-applications',products:'products',categories:'product-categories',reels:'reels-all',kycQueue:'kyc',events:'events',offers:'offers',reports:'reports',matches:'matching',agreements:'agreements',notifications:'notifications',auditLogs:'logs',adminUsers:'roles',aiConversations:'ai-monitoring',searchQueries:'ai-monitoring',settings:'settings',orders:'orders',enquiries:'enquiries',supportTickets:'support-tickets',offlineSales:'offline-sales',recentRegistrations:'customers',mapPins:'locations',
  };
  for (const [field,module] of Object.entries(fieldModules)) if (!canAccessModule(session.role,module)) payload[field] = [];
  return NextResponse.json(payload);
}
