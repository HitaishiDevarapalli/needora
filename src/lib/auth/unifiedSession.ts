import crypto from 'crypto';
import { cookies } from 'next/headers';
import {
  PlatformRole,
  UnifiedUserSession,
  isAdminRole,
} from '@/lib/rbac';
import {
  ADMIN_COOKIE_NAME,
  MFA_COOKIE_NAME,
  USER_SESSION_COOKIE,
  getEdgeSigningSecret,
} from '@/lib/auth/edgeSession';
import { getSupabaseServiceClient } from '@/lib/supabase/server';

export { USER_SESSION_COOKIE, ADMIN_COOKIE_NAME, MFA_COOKIE_NAME };

const EPHEMERAL_FALLBACK = crypto.randomBytes(32).toString('hex');

function getSecret(): string | null {
  const edgeConfigured = getEdgeSigningSecret();
  if (edgeConfigured) return edgeConfigured;
  if (process.env.NODE_ENV === 'production') {
    return null;
  }
  return EPHEMERAL_FALLBACK;
}

export function signUnifiedSession(payload: UnifiedUserSession): string {
  const secret = getSecret();
  if (!secret) {
    throw new Error('Server user session signing secret is not configured in production.');
  }
  const normalized: UnifiedUserSession = {
    ...payload,
    accountStatus: payload.accountStatus || 'active',
    activeRole: payload.activeRole || payload.roles[0] || 'customer',
  };
  const body = Buffer.from(JSON.stringify(normalized)).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function signMfaAal2Cookie(userId: string, ttlSeconds = 60 * 60 * 8): string {
  const secret = getSecret();
  if (!secret) {
    throw new Error('Server MFA signing secret is not configured in production.');
  }
  const body = Buffer.from(
    JSON.stringify({ userId, aal: 'aal2', exp: Date.now() + ttlSeconds * 1000 })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifyMfaAal2Cookie(token?: string, expectedUserId?: string): boolean {
  const secret = getSecret();
  if (!secret || !token || !token.includes('.')) return false;
  const dotIdx = token.indexOf('.');
  const body = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  const expected = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return false;
  }
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as {
      userId: string;
      aal: string;
      exp: number;
    };
    if (parsed.aal !== 'aal2' || !parsed.exp || Date.now() > parsed.exp) return false;
    if (expectedUserId && parsed.userId !== expectedUserId) return false;
    return true;
  } catch {
    return false;
  }
}

export function verifyUnifiedSessionToken(token?: string): UnifiedUserSession | null {
  const secret = getSecret();
  if (!secret || !token || !token.includes('.')) return null;
  const dotIdx = token.indexOf('.');
  const body = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  const expected = crypto.createHmac('sha256', secret).update(body).digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as UnifiedUserSession;
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    if (parsed.accountStatus && parsed.accountStatus !== 'active') return null;
    if (!Array.isArray(parsed.roles) || parsed.roles.length === 0) {
      parsed.roles = ['customer'] as PlatformRole[];
    }
    if (!parsed.activeRole) {
      parsed.activeRole = parsed.roles[0];
    }
    return parsed;
  } catch {
    return null;
  }
}

export function getServerUnifiedSession(): UnifiedUserSession | null {
  try {
    const store = cookies();
    const token = store.get(USER_SESSION_COOKIE)?.value;
    const session = verifyUnifiedSessionToken(token);
    if (!session) return null;

    // Cross-verify cryptographic MFA cookie so expired/revoked MFA drops immediately
    const mfaToken = store.get(MFA_COOKIE_NAME)?.value;
    if (mfaToken && verifyMfaAal2Cookie(mfaToken, session.userId)) {
      session.mfaVerified = true;
    }
    return session;
  } catch {
    return null;
  }
}

/**
 * Revalidates the signed cookie session against live Supabase RBAC tables
 * so suspensions, rejections, or role revocations apply immediately.
 */
export async function revalidateServerUnifiedSession(): Promise<UnifiedUserSession | null> {
  const cookieSession = getServerUnifiedSession();
  if (!cookieSession) return null;

  const supabase = getSupabaseServiceClient();
  if (!supabase) return cookieSession;

  const [{ data: customer }, { data: userRoles }, { data: retailer }, { data: provider }, { data: admin }] =
    await Promise.all([
      supabase
        .from('customers')
        .select('id, full_name, email, mobile_number, is_active, is_deleted, mobile_verified')
        .eq('id', cookieSession.userId)
        .maybeSingle(),
      supabase
        .from('user_roles')
        .select('role, status')
        .eq('user_id', cookieSession.userId),
      supabase
        .from('retailer_profiles')
        .select('kyc_status, is_active')
        .eq('customer_id', cookieSession.userId)
        .maybeSingle(),
      supabase
        .from('service_provider_profiles')
        .select('approval_status, is_active')
        .eq('customer_id', cookieSession.userId)
        .maybeSingle(),
      supabase
        .from('admin_users')
        .select('role_key, is_active')
        .eq('user_id', cookieSession.userId)
        .maybeSingle(),
    ]);

  if (customer && (customer.is_active === false || customer.is_deleted === true)) {
    return null;
  }

  const activeDbRoles: PlatformRole[] = [];
  if (Array.isArray(userRoles) && userRoles.length > 0) {
    for (const r of userRoles) {
      if (r.status === 'active') {
        activeDbRoles.push(r.role as PlatformRole);
      }
    }
  } else {
    activeDbRoles.push(...cookieSession.roles);
  }

  if (admin?.is_active) {
    const adminRole = (admin.role_key === 'super_admin' ? 'super_admin' : 'admin') as PlatformRole;
    if (!activeDbRoles.includes(adminRole)) activeDbRoles.push(adminRole);
  }
  if (!activeDbRoles.includes('customer') && activeDbRoles.length === 0) {
    activeDbRoles.push('customer');
  }

  const retailerStatus: UnifiedUserSession['retailerStatus'] = !retailer
    ? 'none'
    : retailer.is_active === false
      ? 'suspended'
      : retailer.kyc_status === 'approved'
        ? 'approved'
        : retailer.kyc_status === 'rejected'
          ? 'rejected'
          : 'pending';

  const serviceStatus: UnifiedUserSession['serviceStatus'] = !provider
    ? 'none'
    : provider.is_active === false || provider.approval_status === 'suspended'
      ? 'suspended'
      : provider.approval_status === 'active'
        ? 'approved'
        : 'pending';

  const dedupedRoles = Array.from(new Set(activeDbRoles));
  const safeActiveRole =
    cookieSession.activeRole && dedupedRoles.includes(cookieSession.activeRole)
      ? cookieSession.activeRole
      : isAdminRole(dedupedRoles) && cookieSession.mfaVerified
        ? dedupedRoles.find((r) => isAdminRole([r])) || 'customer'
        : 'customer';

  return {
    ...cookieSession,
    name: customer?.full_name || cookieSession.name,
    email: customer?.email || cookieSession.email,
    phone: customer?.mobile_number || cookieSession.phone,
    roles: dedupedRoles,
    activeRole: safeActiveRole,
    accountStatus: 'active',
    mobileVerified: Boolean(customer?.mobile_verified ?? cookieSession.mobileVerified),
    retailerStatus,
    serviceStatus,
  };
}
