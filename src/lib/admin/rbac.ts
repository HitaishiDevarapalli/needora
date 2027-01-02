export type AdminRoleKey =
  | 'super_admin'
  | 'admin'
  | 'moderator'
  | 'content_manager'
  | 'verification_manager';

export type AdminModuleId =
  | 'overview'
  | 'customers'
  | 'retailers'
  | 'providers'
  | 'shops'
  | 'products'
  | 'product-categories'
  | 'shop-categories'
  | 'service-categories'
  | 'reels-all'
  | 'reels-shop'
  | 'reels-product'
  | 'reels-service'
  | 'events'
  | 'offers'
  | 'dora-ai'
  | 'ai-monitoring'
  | 'matching'
  | 'agreements'
  | 'locations'
  | 'notifications'
  | 'reports'
  | 'kyc'
  | 'orders'
  | 'bookings'
  | 'payments'
  | 'subscriptions'
  | 'banners'
  | 'services'
  | 'reviews'
  | 'retailer-applications'
  | 'service-applications'
  | 'enquiries'
  | 'support-tickets'
  | 'offline-sales'
  | 'roles'
  | 'logs'
  | 'settings'
  | 'profile';

export const ADMIN_ROLE_LABELS: Record<AdminRoleKey, string> = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  moderator: 'Moderator',
  content_manager: 'Content Manager',
  verification_manager: 'Verification Manager',
};

export const ADMIN_ROLE_DESCRIPTIONS: Record<AdminRoleKey, string> = {
  super_admin: 'Full governance over all modules, RBAC role management, platform configuration, and audit logs.',
  admin: 'Operations lead with access to users, marketplace, AI, matching, events, KYC, and reports.',
  moderator: 'Handles customer/content moderation, reels approvals, reported accounts, and matching disputes.',
  content_manager: 'Manages reels (Shop/Product/Service), local events, promotions, and marketplace categories.',
  verification_manager: 'Reviews retailer KYC submissions, verification documents, and merchant onboarding.',
};

const ALL_MODULES: AdminModuleId[] = [
  'overview',
  'customers',
  'retailers',
  'providers',
  'shops',
  'products',
  'product-categories',
  'shop-categories',
  'service-categories',
  'reels-all',
  'reels-shop',
  'reels-product',
  'reels-service',
  'events',
  'offers',
  'dora-ai',
  'ai-monitoring',
  'matching',
  'agreements',
  'locations',
  'notifications',
  'reports',
  'kyc',
  'orders',
  'bookings',
  'payments',
  'subscriptions',
  'banners',
  'services',
  'reviews',
  'retailer-applications',
  'service-applications',
  'enquiries',
  'support-tickets',
  'offline-sales',
  'roles',
  'logs',
  'settings',
  'profile',
];

export const ROLE_ALLOWED_MODULES: Record<AdminRoleKey, AdminModuleId[]> = {
  super_admin: ALL_MODULES,
  admin: ALL_MODULES.filter((m) => m !== 'roles'),
  moderator: [
    'services',
    'reviews',
    'overview',
    'customers',
    'shops',
    'products',
    'reels-all',
    'reels-shop',
    'reels-product',
    'reels-service',
    'matching',
    'agreements',
    'reports',
    'support-tickets',
    'ai-monitoring',
    'logs',
    'profile',
  ],
  content_manager: [
    'banners',
    'services',
    'overview',
    'shops',
    'products',
    'product-categories',
    'shop-categories',
    'service-categories',
    'reels-all',
    'reels-shop',
    'reels-product',
    'reels-service',
    'events',
    'offers',
    'notifications',
    'profile',
  ],
  verification_manager: [
    'overview',
    'retailers',
    'providers',
    'shops',
    'kyc',
    'retailer-applications',
    'service-applications',
    'locations',
    'logs',
    'profile',
  ],
};

export function canAccessModule(role: AdminRoleKey, moduleId: AdminModuleId): boolean {
  const allowed = ROLE_ALLOWED_MODULES[role];
  return Array.isArray(allowed) ? allowed.includes(moduleId) : false;
}

export function canPerformAdminAction(role: AdminRoleKey, action: string): boolean {
  if (role === 'super_admin') return true;

  // Privilege escalation & role changes strictly locked to Super Admin
  if (action === 'update_admin_role' || action === 'update_platform_settings') {
    return false;
  }

  if (role === 'admin') return true;

  if (role === 'moderator') {
    return [
      'toggle_user_status',
      'delete_user',
      'moderate_reel',
      'resolve_report',
      'resolve_support_ticket',
      'update_match',
      'update_agreement',
    ].includes(action);
  }

  if (role === 'content_manager') {
    return [
      'moderate_reel',
      'create_event',
      'update_event',
      'delete_event',
      'toggle_event_status',
      'create_category',
      'create_offer',
      'send_notification',
      'update_product_status',
    ].includes(action);
  }

  if (role === 'verification_manager') {
    return [
      'moderate_kyc',
      'remove_public_photo',
      'toggle_business_verify',
      'reject_partner_application',
      'update_provider_status',
    ].includes(action);
  }

  return false;
}
