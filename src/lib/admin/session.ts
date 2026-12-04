import crypto from 'crypto';
import { cookies } from 'next/headers';
import { AdminRoleKey } from '@/lib/admin/rbac';

const COOKIE_NAME = 'needora_admin_session';

export interface AdminSessionPayload {
  userId: string;
  name: string;
  email: string;
  role: AdminRoleKey;
  exp: number;
}

const EPHEMERAL_FALLBACK = crypto.randomBytes(32).toString('hex');

function getSigningSecret(): string | null {
  const configured =
    process.env.ADMIN_SESSION_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (configured) return configured;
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
  const [body, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', secret).update(body).digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as AdminSessionPayload;
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function getServerAdminSession(): AdminSessionPayload | null {
  try {
    const store = cookies();
    const token = store.get(COOKIE_NAME)?.value;
    return verifyAdminToken(token);
  } catch {
    return null;
  }
}

export const ADMIN_COOKIE_NAME = COOKIE_NAME;
