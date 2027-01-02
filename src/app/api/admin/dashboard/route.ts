import { asAgreement } from '@/lib/agreements';
import { chosenBadges, loadGold } from '@/lib/supabase/goldBadge';
import { NextResponse } from 'next/server';
import { getServerAdminSession } from '@/lib/admin/session';
import { canAccessModule, type AdminModuleId } from '@/lib/admin/rbac';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { mapProduct, mapReel, publicAssetUrl } from '@/lib/supabase/catalog';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const session = await getServerAdminSession();
  if (!session) return NextResponse.json({ error: 'Admin sign-in required.' }, { status: 401 });
  const moduleId = (new URL(request.url).searchParams.get('module') || 'overview') as AdminModuleId;
  if (!canAccessModule(session.role, moduleId)) return NextResponse.json({ error: 'Module access denied.' }, { status: 403 });
  const database = getSupabaseServiceClient();
  if (!database) {
    return NextResponse.json({
      dbConnected: false,
      moduleId,
      kpis: { totalCustomers: 0, totalRetailers: 0, totalServiceProviders: 0, totalShops: 0, totalProducts: 0, totalReels: 0, totalEvents: 0, pendingApprovals: 0 },
      customers: [], retailers: [], providers: [], shops: [], retailerApplications: [], serviceApplications: [],
      products: [], categories: [], reels: [], kycQueue: [], pendingApprovalsList: [], recentRegistrations: [],
      events: [], offers: [], reports: [], matches: [], agreements: [], notifications: [], auditLogs: [],
      adminUsers: [], aiStats: { totalConversations: 0, totalSearches: 0 }, aiConversations: [], searchQueries: [],
      settings: [], orders: [], enquiries: [], supportTickets: [], offlineSales: [], mapPins: [],
      growthSeries: [], popularServiceCategories: [], recentActivities: [], topViewedShops: [], topViewedProducts: [],
      locations: [], truncated: false,
    });
  }
  const tables = [
    'customers', 'retailer_profiles', 'service_provider_profiles', 'products', 'services', 'categories',
    'product_reels', 'events', 'coupons_offers', 'platform_reports_complaints', 'provider_leads',
    'service_matching_agreements', 'notifications', 'admin_audit_logs', 'conversations',
    'customer_searches', 'flagged_content', 'platform_settings', 'orders', 'customer_enquiries', 'admin_users',
    'support_tickets', 'pos_sales_imports', 'messages', 'website_visit_events', 'service_appointments',
  ];
  const newestBy: Record<string, string> = { website_visit_events: 'visited_at' };
  const results = await Promise.all(tables.map(table => database.from(table)
    .select(table === 'orders' ? '*, items:order_items(product_name,quantity,unit_price_inr), history:order_status_logs(previous_status,new_status,note,created_at)' : '*', { count: 'exact' })
    .order(newestBy[table] || 'created_at', { ascending: false }).limit(1000)));
  // One table that cannot be read is reported, and everything else still opens.
  const unavailable = tables.filter((_, index) => results[index].error);
  results.forEach((result, index) => { if (result.error) console.error('Admin records unavailable:', tables[index], result.error.code, result.error.message); });
  if (unavailable.length === tables.length) return NextResponse.json({ error: 'The database is not answering. Try again in a moment.' }, { status: 503 });
  const gold = await loadGold(database);
  const rows: Record<string, Record<string, any>[]> = {};
  const counts: Record<string, number> = {};
  results.forEach((result, index) => {
    const sorted = [...((result.data || []) as unknown as Record<string, any>[])].sort((a, b) => {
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
    language: row.preferred_language, city: row.city || row.location_label || '',
    role: rows.retailer_profiles.some(r => r.customer_id === row.id) ? 'Retailer Partner'
      : rows.service_provider_profiles.some(p => p.customer_id === row.id) ? 'Service Partner'
      : rows.admin_users.some(a => a.user_id === row.id) ? 'Admin'
      : 'Customer',
    status: row.is_deleted ? 'deleted' : row.is_active ? 'active' : 'suspended',
    enquiriesCount: countFor('customer_enquiries', 'customer_id', row.id),
    ordersCount: countFor('orders', 'customer_id', row.id), createdAt: row.created_at,
  }));
  const privateDocument = (path: string | null) =>
    canAccessModule(session.role, 'kyc') && path && !/^https?:/i.test(path)
      ? '/api/media/document?portal=admin&path=' + encodeURIComponent(path)
      : path && /^https?:/i.test(path)
        ? path
        : null;
  const given = chosenBadges(rows.platform_settings as any);
  const retailers = rows.retailer_profiles.map(row => ({
    id: row.id, businessId: row.id, groupId: row.business_id || row.id, businessName: row.business_name, name: row.business_name,
    ownerName: row.legal_name || customers.find(customer => customer.id === row.customer_id)?.name || '',
    ownerEmail: row.contact_email, ownerPhone: row.contact_phone, email: row.contact_email,
    address: row.address_line || '', locality: row.locality || '', category: row.primary_category, city: row.city, gstin: row.gstin,
    goldBadge: gold.get(row.id) || false, badgeGiven: given[row.id] || (row.is_gold ? 'gold' : null), verified: row.kyc_status === 'approved', status: row.is_active ? row.kyc_status === 'approved' ? 'active' : row.kyc_status : 'suspended',
    kycStatus: row.kyc_status, documentType: row.trade_license_number || 'Retailer KYC', publicPhoto: row.logo_url || null, publicCover: row.cover_image_url || null,
    kycDocumentPath: row.kyc_document_path || null,
    documentUrl: privateDocument(row.kyc_document_path), fileUrl: privateDocument(row.kyc_document_path),
    reviewStatus: row.kyc_status === 'approved' ? 'verified' : row.kyc_status, reviewNotes: row.kyc_rejection_reason, pincode: row.pincode,
    productsCount: countFor('products', 'retailer_id', row.id),
    enquiriesCount: countFor('customer_enquiries', 'target_merchant_id', row.id),
    latitude: row.latitude, longitude: row.longitude, createdAt: row.created_at, updatedAt: row.updated_at,
  }));
  const providers = rows.service_provider_profiles.map(row => ({
    id: row.id, businessId: row.id, groupId: row.business_id || row.id, providerName: row.provider_name, businessName: row.provider_name,
    serviceName: row.skills?.[0] || row.primary_category || 'Local Service',
    contactPerson: customers.find(customer => customer.id === row.customer_id)?.name || row.provider_name,
    address: row.workshop_address || row.locality || '',
    locality: row.locality || row.city || '',
    category: row.primary_category, city: row.city, phone: row.contact_phone, email: row.contact_email,
    goldBadge: gold.get(row.id) || false, badgeGiven: given[row.id] || (row.is_gold ? 'gold' : null), verified: row.approval_status === 'active', status: row.approval_status,
    kycStatus: row.approval_status, kycDocumentPath: row.kyc_document_path || null,
    documentUrl: privateDocument(row.kyc_document_path), fileUrl: privateDocument(row.kyc_document_path), documentType: 'Service partner KYC', publicPhoto: publicAssetUrl('user-avatars', row.profile_image_url), publicCover: row.cover_image_url || null,
    ownerName: customers.find(customer => customer.id === row.customer_id)?.name || '', ownerPhone: row.contact_phone, ownerEmail: row.contact_email,
    reviewStatus: row.approval_status === 'active' ? 'verified' : row.approval_status === 'under_review' ? 'pending' : row.approval_status,
    reviewNotes: row.review_notes, pincode: row.pincode, skills: row.skills || [],
    bookingsCount: countFor('service_appointments', 'provider_id', row.id),
    enquiriesCount: countFor('customer_enquiries', 'target_merchant_id', row.id),
    latitude: row.latitude, longitude: row.longitude, createdAt: row.created_at, updatedAt: row.updated_at,
  }));
  const kycQueue = [
    ...rows.retailer_profiles.filter(row=>row.kyc_document_path).map(row=>({id:row.id,businessId:row.id,businessName:row.business_name,ownerName:row.legal_name||customers.find(customer=>customer.id===row.customer_id)?.name||'',gstin:row.gstin,fileUrl:privateDocument(row.kyc_document_path),documentType:row.trade_license_number||'Retailer KYC',publicPhoto:row.logo_url||null,publicCover:row.cover_image_url||null,ownerPhone:row.contact_phone,ownerEmail:row.contact_email,address:row.address_line,city:row.city,pincode:row.pincode,latitude:row.latitude,longitude:row.longitude,category:row.primary_category,partnerType:'Retailer',reviewStatus:row.kyc_status==='approved'?'verified':row.kyc_status,reviewNotes:row.kyc_rejection_reason,createdAt:row.created_at})),
    ...rows.service_provider_profiles.filter(row=>row.kyc_document_path).map(row=>({id:row.id,businessId:row.id,businessName:row.provider_name,ownerName:customers.find(customer=>customer.id===row.customer_id)?.name||'',gstin:'',fileUrl:privateDocument(row.kyc_document_path),documentType:'Service provider KYC',publicPhoto:publicAssetUrl('user-avatars',row.profile_image_url),publicCover:row.cover_image_url||null,ownerPhone:row.contact_phone,ownerEmail:row.contact_email,address:row.workshop_address,city:row.city,pincode:row.pincode,latitude:row.latitude,longitude:row.longitude,category:row.primary_category,partnerType:'Service partner',reviewStatus:row.approval_status==='active'?'verified':row.approval_status==='under_review'?'pending':row.approval_status,reviewNotes:row.review_notes,createdAt:row.created_at})),
  ].sort((a,b)=>Number(b.reviewStatus==='pending')-Number(a.reviewStatus==='pending')||String(b.createdAt).localeCompare(String(a.createdAt)));
  const reels = rows.product_reels.map(row => ({
    ...mapReel(row), playbackUrl: publicAssetUrl('reels-videos', row.video_storage_path), thumbnailUrl: publicAssetUrl('product-images', row.thumbnail_storage_path),
    likes: row.likes_count, shares: row.shares_count,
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
    totalAmount: Number(row.total_inr), address: row.shipping_address?.address, city: row.shipping_address?.city,
    paymentMethod: row.payment_method, paymentStatus: row.payment_status, createdAt: row.created_at,
    items: (row.items || []).map((item: Record<string, any>) => ({ name: item.product_name, quantity: item.quantity, price: Number(item.unit_price_inr) })),
    history: [...(row.history || [])].sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)))
      .map((entry: Record<string, any>) => ({ status: entry.new_status, note: entry.note, createdAt: entry.created_at })),
  }));
  const nameOf = (customerId?: string) => customers.find(customer => customer.id === customerId)?.name || '';
  const providerOf = (providerId?: string) => providers.find(provider => provider.id === providerId)?.providerName || '';
  const appointmentOf = (id?: string) => rows.service_appointments.find(row => row.id === id);
  const serviceOf = (id?: string) => rows.services.find(row => row.id === id)?.service_name || '';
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
    unavailable, services: rows.services.map(row => ({ id: row.id, name: row.service_name, category: row.category, subcategory: row.sub_category || '', description: row.description || '', providerName: providerOf(row.provider_id), createdAt: row.created_at, updatedAt: row.updated_at })),
    products: rows.products.map(row => ({ ...mapProduct(row), category: row.category, subcategory: row.sub_category || '', price: Number(row.base_price),
      listingStatus: row.moderation_status, retailerName: retailers.find(retailer => retailer.id === row.retailer_id)?.businessName })),
    categories: rows.categories.map(row => ({ id: row.id, name: row.name, slug: row.slug,
      categoryType: row.category_type, status: row.is_active ? 'active' : 'inactive' })),
    reels, kycQueue, pendingApprovalsList: pending, recentRegistrations: customers.slice(0, 8),
    events: rows.events.map(row => ({ ...row, startDate: row.starts_at, endDate: row.ends_at, bannerUrl: row.banner_url, status: row.is_published ? 'published' : 'draft' })),
    offers: rows.coupons_offers.map(row => ({ ...row, publicationStatus: row.is_active ? 'active' : 'inactive', endDate: row.valid_until })),
    reports:[...rows.platform_reports_complaints.map(row=>({...row,targetType:row.item_type,reason:row.complaint_details||row.issue_type,status:row.status==='solved'?'actioned':row.status==='closed'?'dismissed':'pending',createdAt:row.created_at})),...rows.flagged_content.map(row=>({...row,targetType:row.item_type,reason:row.report_reason,status:row.admin_action==='pending'?'pending':row.admin_note?.startsWith('Dismissed')?'dismissed':'actioned',createdAt:row.created_at}))],
    matches: rows.provider_leads.map(row => {
      const appointment = appointmentOf(row.appointment_id);
      return {
        id: row.id, matchStatus: row.status, providerName: providerOf(row.provider_id), createdAt: row.created_at, expiresAt: row.expires_at,
        customerName: appointment?.customer_name || nameOf(appointment?.customer_id), customerPhone: appointment?.customer_phone || '',
        serviceName: serviceOf(appointment?.service_id), address: appointment?.service_address || '', date: appointment?.appointment_date || null, timeSlot: appointment?.time_slot || '',
      };
    }),
    agreements: rows.service_matching_agreements.map(row => ({
      ...asAgreement(row), agreementStatus: row.agreement_status, customerName: row.customer_name || nameOf(row.customer_id), providerName: providerOf(row.provider_id),
      serviceName: row.title || serviceOf(appointmentOf(row.appointment_id)?.service_id), termsAccepted: row.terms_accepted, createdAt: row.created_at,
      inspectionFee: Number(row.agreed_inspection_fee_inr || 0), estimatedTotal: row.estimated_total_inr == null ? null : Number(row.estimated_total_inr),
    })),
    notifications: rows.notifications.map(row => ({
      id: row.id, title: row.title, message: row.message, actionUrl: row.action_url, isRead: row.is_read, createdAt: row.created_at,
      recipientName: nameOf(row.user_id) || rows.admin_users.find(admin => admin.user_id === row.user_id)?.full_name || '', mine: row.user_id === session.userId,
    })),
    auditLogs: rows.admin_audit_logs.map(row => ({ id: row.id, action: row.action_done, entityType: row.item_type,
      entityId: row.item_id, metadata: row.change_details, createdAt: row.created_at,
      actorName: rows.admin_users.find(admin => admin.id === row.admin_id)?.full_name || '',
      entityName: row.item_name || [...retailers, ...providers].find(partner => partner.id === row.item_id)?.businessName || nameOf(row.item_id) ||
        rows.products.find(product => product.id === row.item_id)?.product_name || '' })),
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
    searchQueries: rows.customer_searches.map(row => ({ id: row.id, query: row.search_query, mode: row.search_mode,
      location: row.search_location || row.search_city || '', results: row.result_count, createdAt: row.created_at })), settings: rows.platform_settings.map(row => ({ id: row.id, key: row.setting_name, value: row.setting_value, updatedAt: row.updated_at })),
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
    growthSeries: [], popularServiceCategories: [], recentActivities: [], topViewedShops: [], topViewedProducts: [],
    locations: Object.values([...retailers.map(row => ({ ...row, kind: 'shops' as const })), ...providers.map(row => ({ ...row, kind: 'providers' as const }))]
      .reduce((map: Record<string, { id: string; city: string; locality: string; shops: number; providers: number }>, row) => {
        const id = `${row.city || ''}|${row.locality || ''}`.toLowerCase();
        map[id] = map[id] || { id, city: row.city || '', locality: row.locality || '', shops: 0, providers: 0 };
        map[id][row.kind] += 1;
        return map;
      }, {})),
    truncated: results.some(result => (result.count || 0) > 1000),
  };
  const fieldModules: Record<string, AdminModuleId> = {
    customers:'customers',retailers:'retailers',providers:'providers',shops:'shops',retailerApplications:'retailer-applications',serviceApplications:'service-applications',products:'products',services:'services',categories:'product-categories',reels:'reels-all',kycQueue:'kyc',events:'events',offers:'offers',reports:'reports',matches:'matching',agreements:'agreements',notifications:'notifications',auditLogs:'logs',adminUsers:'roles',aiConversations:'ai-monitoring',searchQueries:'ai-monitoring',settings:'settings',orders:'orders',enquiries:'enquiries',supportTickets:'support-tickets',offlineSales:'offline-sales',recentRegistrations:'customers',mapPins:'locations',
  };
  for (const [field,module] of Object.entries(fieldModules)) if (!canAccessModule(session.role,module)) payload[field] = [];
  return NextResponse.json(payload);
}
