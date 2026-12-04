import crypto from 'crypto';
import { cookies } from 'next/headers';
import { PlatformRole, UnifiedUserSession } from '@/lib/rbac';

export const USER_SESSION_COOKIE = 'needora_user_session';

const EPHEMERAL_FALLBACK = crypto.randomBytes(32).toString('hex');

function getSecret(): string | null {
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

export function signUnifiedSession(payload: UnifiedUserSession): string {
  const secret = getSecret();
  if (!secret) {
    throw new Error('Server user session signing secret is not configured in production.');
  }
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifyUnifiedSessionToken(token?: string): UnifiedUserSession | null {
  const secret = getSecret();
  if (!secret || !token || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', secret).update(body).digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as UnifiedUserSession;
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    if (!Array.isArray(parsed.roles) || parsed.roles.length === 0) {
      parsed.roles = ['customer'] as PlatformRole[];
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
    return verifyUnifiedSessionToken(token);
  } catch {
    return null;
  }
}
