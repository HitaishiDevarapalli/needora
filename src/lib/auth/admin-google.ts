import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import type { User } from '@supabase/supabase-js';
import { getSupabaseServiceClient } from '@/lib/supabase/server';

const COOKIE = 'needora_admin_google';
export function isApprovedAdminEmail(email?: string | null) {
  return email?.trim().toLowerCase() === 'needora.tech@gmail.com';
}
const key = () => process.env.ADMIN_SESSION_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || '';
export function verifiedTokenClaims(token: string): { session_id?: string; aal?: string; amr?: Array<{method:string;timestamp:number}> } {
  try { return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()); } catch { return {}; }
}
export function signAdminGoogleProof(userId: string, sessionId: string, issuedAt = Date.now()) {
  const data = Buffer.from(JSON.stringify({ uid:userId, sid:sessionId, iat:issuedAt, exp:issuedAt + 8*60*60*1000 })).toString('base64url');
  return data + '.' + createHmac('sha256', key()).update(data).digest('base64url');
}
export function validateAdminGoogleProof(proof: string, userId: string, sessionId: string | undefined, validAfter = 0) {
  if (!key() || !sessionId || proof.length > 2000) return false;
  try {
    const [data, signature, extra] = proof.split('.');
    const expected = createHmac('sha256', key()).update(data).digest('base64url');
    if (extra || !signature || signature.length !== expected.length || !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return false;
    const value = JSON.parse(Buffer.from(data, 'base64url').toString());
    return value.uid === userId && value.sid === sessionId && value.exp > Date.now() && value.iat >= validAfter && value.iat <= Date.now();
  } catch { return false; }
}
export async function hasAdminGoogleProof(user: User, token: string, requireTotp = false) {
  const value = (await cookies()).get(COOKIE)?.value || '';
  const claims = verifiedTokenClaims(token);
  if (requireTotp && (claims.aal !== 'aal2' || !claims.amr?.some(item => item.method === 'totp'))) return false;
  return validateAdminGoogleProof(value, user.id, claims.session_id, Number(user.app_metadata?.needora_admin_recovery_after || 0));
}
export async function saveAdminGoogleProof(userId: string, sessionId: string) {
  if (!key()) throw new Error('Admin authentication unavailable');
  (await cookies()).set(COOKIE, signAdminGoogleProof(userId, sessionId), { httpOnly:true, secure:process.env.NODE_ENV==='production', sameSite:'lax', path:'/', maxAge:8*60*60 });
}
export async function preapprovedAdmin(user: User) {
  const db = getSupabaseServiceClient();
  if (!db || !user.email_confirmed_at || !user.email || !isApprovedAdminEmail(user.email)) return null;
  const [admin, customer] = await Promise.all([
    db.from('admin_users').select('id,role_key,corporate_email').eq('user_id',user.id).eq('is_active',true).maybeSingle(),
    db.from('customers').select('is_active,is_deleted').eq('id',user.id).maybeSingle(),
  ]);
  if (admin.error || customer.error || !customer.data?.is_active || customer.data.is_deleted || !admin.data) return null;
  if (admin.data.corporate_email.trim().toLowerCase() !== user.email.trim().toLowerCase()) return null;
  return admin.data;
}
