export type PlatformRole =
  | 'customer'
  | 'retailer_partner'
  | 'service_partner'
  | 'service_provider'
  | 'super_admin'
  | 'admin'
  | 'moderator'
  | 'content_manager'
  | 'verification_manager';

export type PortalSwitchRole = 'customer' | 'retailer_partner' | 'service_provider' | 'admin' | 'super_admin';

export interface UnifiedUserSession {
  userId: string;
  name: string;
  email: string;
  phone: string;
  roles: PlatformRole[];
  activeRole?: PlatformRole;
  accountStatus?: 'active' | 'suspended' | 'rejected' | 'deleted';
  mobileVerified?: boolean;
  mfaEnabled?: boolean;
  mfaVerified?: boolean;
  authMethod?: 'phone_otp' | 'google_oauth' | 'email_password' | 'admin_oauth_totp';
  retailerStatus: 'none' | 'pending' | 'approved' | 'rejected' | 'suspended';
  serviceStatus: 'none' | 'pending' | 'approved' | 'rejected' | 'suspended';
  exp: number;
}

export interface AuthorizationContext {
  requiredRoles?: PlatformRole[];
  resourceOwnerId?: string | null;
  requireActivePartnerStatus?: 'retailer' | 'service';
  requireMfaForAdmin?: boolean;
  disallowSuspended?: boolean;
}

export function normalizePlatformRole(role: string | undefined | null): PlatformRole {
  if (!role) return 'customer';
  if (role === 'service_partner') return 'service_provider';
  return role as PlatformRole;
}

export function isServiceRole(role: PlatformRole): boolean {
  return role === 'service_partner' || role === 'service_provider';
}

export function isAdminRole(roles: PlatformRole[]): boolean {
  return roles.some((r) =>
    ['super_admin', 'admin', 'moderator', 'content_manager', 'verification_manager'].includes(r)
  );
}

export function hasPlatformRole(roles: PlatformRole[], required: PlatformRole[]): boolean {
  return required.some((req) => {
    if (isServiceRole(req)) {
      return roles.some((r) => isServiceRole(r));
    }
    return roles.includes(req);
  });
}

export function getDefaultDashboardForRole(role: PlatformRole | undefined): string {
  switch (normalizePlatformRole(role)) {
    case 'retailer_partner':
      return '/retailer/dashboard';
    case 'service_provider':
      return '/provider/dashboard';
    case 'super_admin':
    case 'admin':
    case 'moderator':
    case 'content_manager':
    case 'verification_manager':
      return '/admin/dashboard';
    default:
      return '/customer';
  }
}

/**
 * Returns only the roles the user is actively approved to switch into.
 * Pending/rejected/suspended merchant applications are excluded.
 */
export function getApprovedSwitchableRoles(session: UnifiedUserSession | null): PlatformRole[] {
  if (!session || (session.accountStatus && session.accountStatus !== 'active')) {
    return [];
  }

  const out: PlatformRole[] = [];
  if (hasPlatformRole(session.roles, ['customer'])) {
    out.push('customer');
  }
  if (hasPlatformRole(session.roles, ['retailer_partner']) && session.retailerStatus === 'approved') {
    out.push('retailer_partner');
  }
  if (hasPlatformRole(session.roles, ['service_provider', 'service_partner']) && session.serviceStatus === 'approved') {
    out.push('service_provider');
  }
  if (session.roles.includes('super_admin')) {
    out.push('super_admin');
  } else if (isAdminRole(session.roles)) {
    out.push('admin');
  }

  return Array.from(new Set(out));
}

export function canSwitchToRole(session: UnifiedUserSession | null, targetRole: PlatformRole): boolean {
  const normalizedTarget = normalizePlatformRole(targetRole);
  return getApprovedSwitchableRoles(session).some((r) => normalizePlatformRole(r) === normalizedTarget);
}

/**
 * Centralized server-side RBAC + Account Status + MFA + Ownership enforcement.
 */
export function authorizeUserAction(
  session: UnifiedUserSession | null,
  ctx: AuthorizationContext
): { authorized: true } | { authorized: false; status: number; reason: string } {
  if (!session) {
    return { authorized: false, status: 401, reason: 'Authentication required.' };
  }

  if (session.accountStatus && session.accountStatus !== 'active') {
    return {
      authorized: false,
      status: 403,
      reason: `Account is ${session.accountStatus}. Access to Needora portals is restricted.`,
    };
  }

  const adminOverride = isAdminRole(session.roles);

  if (ctx.requireMfaForAdmin && adminOverride && !session.mfaVerified) {
    return {
      authorized: false,
      status: 403,
      reason: 'Google Authenticator TOTP (AAL2) verification is required for admin operations.',
    };
  }

  if (ctx.requiredRoles && ctx.requiredRoles.length > 0) {
    const hasRole = hasPlatformRole(session.roles, ctx.requiredRoles);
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
    if (session.retailerStatus === 'suspended' || session.retailerStatus === 'rejected') {
      return {
        authorized: false,
        status: 403,
        reason: `Retailer account is ${session.retailerStatus}; dashboard access is disabled.`,
      };
    }
    if (session.retailerStatus !== 'approved') {
      return {
        authorized: false,
        status: 403,
        reason: 'Retailer application is pending admin approval.',
      };
    }
  }

  if (ctx.requireActivePartnerStatus === 'service' && !adminOverride) {
    if (session.serviceStatus === 'suspended' || session.serviceStatus === 'rejected') {
      return {
        authorized: false,
        status: 403,
        reason: `Service provider account is ${session.serviceStatus}; dashboard access is disabled.`,
      };
    }
    if (session.serviceStatus !== 'approved') {
      return {
        authorized: false,
        status: 403,
        reason: 'Service provider application is pending admin approval.',
      };
    }
  }

  return { authorized: true };
}
