import type { AdminRoleKey } from '@/lib/admin/rbac';
import type { PlatformRole, UnifiedUserSession } from '@/lib/rbac';

export const USER_SESSION_COOKIE = 'needora_user_session';
export const ADMIN_COOKIE_NAME = 'needora_admin_session';
export const MFA_COOKIE_NAME = 'needora_mfa_verified';

export interface EdgeAdminSessionPayload {
  userId: string;
  name: string;
  email: string;
  role: AdminRoleKey;
  mfaVerified?: boolean;
  exp: number;
}

export function getEdgeSigningSecret(): string | null {
  const configured =
    process.env.SESSION_SECRET ||
    process.env.ADMIN_SESSION_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY;
  return configured && configured.trim().length >= 16 ? configured.trim() : null;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(input: string): Uint8Array {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function stringToBytes(input: string): Uint8Array {
  return new TextEncoder().encode(input);
}

function timingSafeStringEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function computeHmacBase64Url(secret: string, body: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    stringToBytes(secret) as BufferSource,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, stringToBytes(body) as BufferSource);
  return bytesToBase64Url(new Uint8Array(signature));
}

export async function signUnifiedSessionEdge(payload: UnifiedUserSession, overrideSecret?: string): Promise<string> {
  const secret = overrideSecret || getEdgeSigningSecret();
  if (!secret) {
    throw new Error('Server session signing secret is not configured.');
  }
  const body = bytesToBase64Url(stringToBytes(JSON.stringify(payload)));
  const sig = await computeHmacBase64Url(secret, body);
  return `${body}.${sig}`;
}

export async function verifyUnifiedSessionTokenEdge(
  token?: string | null,
  overrideSecret?: string
): Promise<UnifiedUserSession | null> {
  const secret = overrideSecret || getEdgeSigningSecret();
  if (!secret || !token || !token.includes('.')) return null;

  const dotIdx = token.indexOf('.');
  const body = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!body || !sig) return null;

  try {
    const expected = await computeHmacBase64Url(secret, body);
    if (!timingSafeStringEqual(sig, expected)) return null;

    const json = new TextDecoder().decode(base64UrlToBytes(body));
    const parsed = JSON.parse(json) as UnifiedUserSession;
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

export async function verifyAdminTokenEdge(
  token?: string | null,
  overrideSecret?: string
): Promise<EdgeAdminSessionPayload | null> {
  const secret = overrideSecret || getEdgeSigningSecret();
  if (!secret || !token || !token.includes('.')) return null;

  const dotIdx = token.indexOf('.');
  const body = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!body || !sig) return null;

  try {
    const expected = await computeHmacBase64Url(secret, body);
    if (!timingSafeStringEqual(sig, expected)) return null;

    const json = new TextDecoder().decode(base64UrlToBytes(body));
    const parsed = JSON.parse(json) as EdgeAdminSessionPayload;
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function verifyMfaAal2CookieEdge(
  token?: string | null,
  expectedUserId?: string,
  overrideSecret?: string
): Promise<boolean> {
  const secret = overrideSecret || getEdgeSigningSecret();
  if (!secret || !token || !token.includes('.')) return false;

  const dotIdx = token.indexOf('.');
  const body = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!body || !sig) return false;

  try {
    const expected = await computeHmacBase64Url(secret, body);
    if (!timingSafeStringEqual(sig, expected)) return false;

    const json = new TextDecoder().decode(base64UrlToBytes(body));
    const parsed = JSON.parse(json) as { userId: string; aal: string; exp: number };
    if (parsed.aal !== 'aal2' || !parsed.exp || Date.now() > parsed.exp) return false;
    if (expectedUserId && parsed.userId !== expectedUserId) return false;
    return true;
  } catch {
    return false;
  }
}
