import type { UnifiedUserSession } from '@/lib/rbac';

export function safeReturnPath(value: string | null | undefined, fallback = '/') {
  if (
    !value ||
    !value.startsWith('/') ||
    value.startsWith('//') ||
    value.includes('\\') ||
    value === '/api' ||
    value.startsWith('/api/') ||
    /^\/(auth\/callback|login|signup)(?:[/?#]|$)/.test(value)
  ) {
    return fallback;
  }
  return value;
}

export function accountDestination(session: UnifiedUserSession) {
  if (
    session.roles.some((role) =>
      ['admin', 'super_admin', 'content_manager', 'moderator', 'verification_manager'].includes(role)
    )
  ) {
    return '/admin';
  }
  if (session.retailerStatus !== 'none') return '/retailer';
  if (session.serviceStatus !== 'none') return '/service-partner';
  return '/';
}
