import crypto from 'crypto';
import { cookies } from 'next/headers';
import { AdminRoleKey } from '@/lib/admin/rbac';
import { isAdminRole } from '@/lib/rbac';
import {
  ADMIN_COOKIE_NAME,
  getEdgeSigningSecret,
  EdgeAdminSessionPayload,
} from '@/lib/auth/edgeSession';
import {
  getServerUnifiedSession,
  revalidateServerUnifiedSession,
} from '@/lib/auth/unifiedSession';

export type AdminSessionPayload = EdgeAdminSessionPayload;
export { ADMIN_COOKIE_NAME };

const EPHEMERAL_FALLBACK = crypto.randomBytes(32).toString('hex');

function getSigningSecret(): string | null {
  const edgeConfigured = getEdgeSigningSecret();
  if (edgeConfigured) return edgeConfigured;
  if (process.env.NODE_ENV === 'production') {
    return null;
  }
  return EPHEMERAL_FALLBACK;
}

export function signAdminToken(payload: AdminSessionPayload): string {
  const secret = getSigningSecret();
  if (!secret) {
    throw new Error('Server session signing secret is not configured in production.');
  }
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifyAdminToken(token: string | undefined): AdminSessionPayload | null {
  const secret = getSigningSecret();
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
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as AdminSessionPayload;
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    if (parsed.mfaVerified !== true) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function getServerAdminSession(): AdminSessionPayload | null {
  try {
    const store = cookies();
    const token = store.get(ADMIN_COOKIE_NAME)?.value;
    const directAdmin = verifyAdminToken(token);
    if (directAdmin) return directAdmin;

    // Centralized unified session bridge: if signed-in user holds an admin role AND passed MFA AAL2
    const unified = getServerUnifiedSession();
    if (unified && unified.mfaVerified && isAdminRole(unified.roles)) {
      const adminRole = (unified.roles.find((r) =>
        ['super_admin', 'admin', 'moderator', 'content_manager', 'verification_manager'].includes(r)
      ) || 'admin') as AdminRoleKey;
      return {
        userId: unified.userId,
        name: unified.name,
        email: unified.email,
        role: adminRole,
        mfaVerified: true,
        exp: unified.exp,
      };
    }

    return null;
  } catch {
    return null;
  }
}

/**
 * Revalidates Admin session against live DB roles and active status before sensitive mutations.
 */
export async function revalidateServerAdminSession(): Promise<AdminSessionPayload | null> {
  const base = getServerAdminSession();
  if (!base) return null;

  const unified = await revalidateServerUnifiedSession();
  if (unified) {
    if (!isAdminRole(unified.roles) || !unified.mfaVerified) {
      return null;
    }
    const adminRole = (unified.roles.find((r) =>
      ['super_admin', 'admin', 'moderator', 'content_manager', 'verification_manager'].includes(r)
    ) || 'admin') as AdminRoleKey;
    return {
      userId: unified.userId,
      name: unified.name,
      email: unified.email,
      role: adminRole,
      mfaVerified: true,
      exp: unified.exp,
    };
  }

  return base;
}
