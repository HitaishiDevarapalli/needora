export type PlatformRole =
  | 'customer'
  | 'retailer_partner'
  | 'service_partner'
  | 'super_admin'
  | 'admin'
  | 'moderator'
  | 'content_manager'
  | 'verification_manager';

export interface UnifiedUserSession {
  userId: string;
  name: string;
  email: string;
  phone: string;
  avatarUrl?: string;
  roles: PlatformRole[];
  retailerStatus: 'none' | 'pending' | 'approved' | 'rejected' | 'suspended';
  serviceStatus: 'none' | 'pending' | 'approved' | 'rejected' | 'suspended';
  retailerId?: string;
  providerId?: string;
  state?: 'Andhra Pradesh';
  preferredLanguage?: 'en' | 'te' | 'hi';
  isProfileCompleted?: boolean;
  mfaEnabled?: boolean;
  emailVerified?: boolean;
  exp: number;
}

export interface AuthorizationContext {
  requiredRoles?: PlatformRole[];
  resourceOwnerId?: string | null;
  requireActivePartnerStatus?: 'retailer' | 'service';
  disallowSuspended?: boolean;
}

export function isAdminRole(roles: PlatformRole[]): boolean {
  return roles.some((r) =>
    ['super_admin', 'admin', 'moderator', 'content_manager', 'verification_manager'].includes(r)
  );
}

/**
 * Centralized server-side RBAC + Ownership + Record Status enforcement.
 */
export function authorizeUserAction(
  session: UnifiedUserSession | null,
  ctx: AuthorizationContext
): { authorized: true } | { authorized: false; status: number; reason: string } {
  if (!session) {
    return { authorized: false, status: 401, reason: 'Authentication required.' };
  }

  const adminOverride = isAdminRole(session.roles);

  if (ctx.requiredRoles && ctx.requiredRoles.length > 0) {
    const hasRole = session.roles.some((r) => ctx.requiredRoles!.includes(r));
    if (!hasRole && !adminOverride) {
      return {
        authorized: false,
        status: 403,
        reason: `Forbidden: requires one of [${ctx.requiredRoles.join(', ')}].`,
      };
    }
  }

  if (ctx.resourceOwnerId && !adminOverride && ctx.resourceOwnerId !== session.userId) {
    return {
      authorized: false,
      status: 403,
      reason: 'Forbidden: you do not own this record.',
    };
  }

  if (ctx.requireActivePartnerStatus === 'retailer' && !adminOverride) {
    if (session.retailerStatus === 'suspended') {
      return {
        authorized: false,
        status: 403,
        reason: 'Retailer account is suspended; publishing disabled.',
      };
    }
    if (session.retailerStatus !== 'approved') {
      return {
        authorized: false,
        status: 403,
        reason: 'Retailer application is not yet approved.',
      };
    }
  }

  if (ctx.requireActivePartnerStatus === 'service' && !adminOverride) {
    if (session.serviceStatus === 'suspended') {
      return {
        authorized: false,
        status: 403,
        reason: 'Service partner account is suspended.',
      };
    }
    if (session.serviceStatus !== 'approved') {
      return {
        authorized: false,
        status: 403,
        reason: 'Service partner application is not yet approved.',
      };
    }
  }

  return { authorized: true };
}
