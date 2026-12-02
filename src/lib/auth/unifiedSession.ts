import crypto from 'crypto';
import { cookies } from 'next/headers';
import { PlatformRole, UnifiedUserSession } from '@/lib/rbac';

export const USER_SESSION_COOKIE = 'needora_user_session';

function getSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    'needora-unified-session-secret'
  );
}

export function signUnifiedSession(payload: UnifiedUserSession): string {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', getSecret()).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifyUnifiedSessionToken(token?: string): UnifiedUserSession | null {
  if (!token || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', getSecret()).update(body).digest('base64url');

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
