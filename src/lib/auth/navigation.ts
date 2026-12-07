import type { UnifiedUserSession } from '@/lib/rbac';
export function safeReturnPath(value: string | null | undefined, fallback = '/') {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\') || /^\/(auth\/callback|login|signup)(?:[/?#]|$)/.test(value)) return fallback;
  return value;
}
export function accountDestination(session: UnifiedUserSession) {
  if (session.roles.some(role => ['admin','super_admin','content_manager','moderator','verification_manager'].includes(role))) return '/admin';
  if (session.retailerStatus === 'approved') return '/retailer';
  if (session.serviceStatus === 'approved') return '/service-partner';
  return session.isProfileCompleted ? '/' : '/customer/onboard-profile';
}
