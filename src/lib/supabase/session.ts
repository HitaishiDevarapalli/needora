import { cookies } from 'next/headers';
import type { Session, User } from '@supabase/supabase-js';
import { createSupabaseAuthClient, getSupabaseServiceClient } from './server';
import type { UnifiedUserSession, PlatformRole } from '@/lib/rbac';

const ACCESS_COOKIE = 'needora_supabase_access';
const REFRESH_COOKIE = 'needora_supabase_refresh';

const IDENTITY_CACHE_TTL_MS = 15_000;
const identityCache = new Map<string, { user: User; expiresAt: number }>();
const profileCache = new Map<string, { session: UnifiedUserSession; expiresAt: number }>();

function clearServerCaches(token?: string, userId?: string) {
  if (token) identityCache.delete(token.slice(-32));
  if (userId) profileCache.delete(userId);
}

export async function saveSupabaseSession(session: Session, rememberMe?: boolean) {
  clearServerCaches(session.access_token, session.user?.id);
  const store = await cookies();
  const options = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/' };
  const persistent = rememberMe ?? (store.get('needora_auth_persistence')?.value !== 'session');
  store.set('needora_auth_persistence', persistent ? 'persistent' : 'session', { ...options, ...(persistent ? { maxAge: 60 * 60 * 24 * 30 } : {}) });
  store.set(ACCESS_COOKIE, session.access_token, { ...options, ...(persistent ? { maxAge: session.expires_in } : {}) });
  store.set(REFRESH_COOKIE, session.refresh_token, { ...options, ...(persistent ? { maxAge: 60 * 60 * 24 * 30 } : {}) });
}

export async function clearSupabaseSession() {
  const store = await cookies();
  const token = store.get(ACCESS_COOKIE)?.value;
  let userId: string | undefined;
  try {
    const identity = await getSupabaseIdentity();
    userId = identity?.id;
  } catch {
    userId = undefined;
  }
  clearServerCaches(token, userId);
  const client = await getSupabaseUserClient();
  if (client) await client.auth.signOut({ scope: 'local' });
  store.delete(ACCESS_COOKIE);
  store.delete(REFRESH_COOKIE);
  store.delete('needora_user_session');
  store.delete('needora_admin_session');
  store.delete('needora_active_role');
  store.delete('needora_auth_persistence');
}

export function isAdminMfaVerified(user: User, verifiedToken: string) {
  const hasVerifiedTotp = Boolean(
    user.factors?.some((factor) => factor.factor_type === 'totp' && factor.status === 'verified')
  );
  if (!hasVerifiedTotp) return false;
  try {
    const claims = JSON.parse(Buffer.from(verifiedToken.split('.')[1], 'base64url').toString('utf8'));
    return claims.aal === 'aal2';
  } catch {
    return false;
  }
}

export function isMfaComplete(user: User, verifiedToken: string) {
  if (!user.factors?.some(factor => factor.status === 'verified')) return true;
  try {
    const claims = JSON.parse(Buffer.from(verifiedToken.split('.')[1], 'base64url').toString('utf8'));
    return claims.aal === 'aal2';
  } catch {
    return false;
  }
}

export async function getFullyAuthenticatedIdentity() {
  const user = await getSupabaseIdentity();
  const store = await cookies();
  const token = store.get(ACCESS_COOKIE)?.value;
  if (!user || !token) return null;
  const activeRole = store.get('needora_active_role')?.value || '';
  if (['admin', 'super_admin'].includes(activeRole)) {
    return isAdminMfaVerified(user, token) ? user : null;
  }
  return user;
}

export async function getSupabaseUserClient() {
  const client = createSupabaseAuthClient();
  if (!client) return null;
  const store = await cookies();
  const accessToken = store.get(ACCESS_COOKIE)?.value;
  const refreshToken = store.get(REFRESH_COOKIE)?.value;
  if (!accessToken || !refreshToken) return null;
  const { data, error } = await client.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
  if (error || !data.session) return null;
  await saveSupabaseSession(data.session);
  return client;
}

export async function getSupabaseIdentity(): Promise<User | null> {
  const client = createSupabaseAuthClient();
  if (!client) return null;
  const store = await cookies();
  const accessToken = store.get(ACCESS_COOKIE)?.value;
  if (accessToken) {
    const key = accessToken.slice(-32);
    const cached = identityCache.get(key);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.user;
    }
    const { data, error } = await client.auth.getUser(accessToken);
    if (!error && data.user) {
      if (identityCache.size > 400) identityCache.clear();
      identityCache.set(key, { user: data.user, expiresAt: Date.now() + IDENTITY_CACHE_TTL_MS });
      return data.user;
    }
  }
  const refreshToken = store.get(REFRESH_COOKIE)?.value;
  if (!refreshToken) return null;
  const { data, error } = await client.auth.refreshSession({ refresh_token: refreshToken });
  if (error || !data.session) return null;
  await saveSupabaseSession(data.session);
  // Ask for the full user: the admin check needs the authenticator details, which a renewal can leave out.
  const fresh = await client.auth.getUser(data.session.access_token);
  return fresh.data.user || data.user;
}

export async function resolveSupabaseUser(user: User): Promise<UnifiedUserSession | null> {
  const cached = profileCache.get(user.id);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.session;
  }
  const client = getSupabaseServiceClient();
  if (!client) return null;
  const [customer, retailer, provider, admin] = await Promise.all([
    client.from('customers').select('full_name, mobile_number, state, preferred_language, is_profile_completed, is_active, is_deleted').eq('id', user.id).maybeSingle(),
    client.from('retailer_profiles').select('id, kyc_status, is_active').eq('customer_id', user.id).maybeSingle(),
    client.from('service_provider_profiles').select('id, approval_status, is_active').eq('customer_id', user.id).maybeSingle(),
    client.from('admin_users').select('full_name, is_active, role_key').eq('user_id', user.id).maybeSingle(),
  ]);
  for (const result of [customer, retailer, provider, admin]) {
    if (result.error) throw result.error;
  }
  if (customer.data && (!customer.data.is_active || customer.data.is_deleted)) return null;
  const roles: PlatformRole[] = ['customer'];
  if (retailer.data) roles.push('retailer_partner');
  if (provider.data) roles.push('service_partner');
  const adminRoles: PlatformRole[] = ['super_admin', 'admin', 'moderator', 'content_manager', 'verification_manager'];
  if (admin.data?.is_active && adminRoles.includes(admin.data.role_key)) roles.push(admin.data.role_key);
  const resolved: UnifiedUserSession = {
    userId: user.id,
    name: customer.data?.full_name || admin.data?.full_name || user.user_metadata.full_name || '',
    email: user.email || '',
    emailVerified: Boolean(user.email_confirmed_at),
    phone: customer.data?.mobile_number || user.phone || '',
    roles,
    retailerId: retailer.data?.id,
    providerId: provider.data?.id,
    state: customer.data?.state,
    preferredLanguage: customer.data?.preferred_language,
    isProfileCompleted: customer.data?.is_profile_completed,
    mfaEnabled: user.factors?.some(factor => factor.status === 'verified') || false,
    retailerStatus: !retailer.data ? 'none' : !retailer.data.is_active ? 'suspended'
      : retailer.data.kyc_status === 'approved' ? 'approved'
      : retailer.data.kyc_status === 'rejected' ? 'rejected' : 'pending',
    serviceStatus: !provider.data ? 'none' : !provider.data.is_active || provider.data.approval_status === 'suspended' ? 'suspended'
      : provider.data.approval_status === 'active' ? 'approved' : 'pending',
    exp: Date.now() + 60 * 60 * 1000,
  };
  if (profileCache.size > 400) profileCache.clear();
  profileCache.set(user.id, { session: resolved, expiresAt: Date.now() + IDENTITY_CACHE_TTL_MS });
  return resolved;
}

/** The signed-in browser's own tokens, for the few calls Supabase only accepts from the person themselves. */
export async function readSessionTokens() {
  const store = await cookies();
  const access_token = store.get(ACCESS_COOKIE)?.value;
  const refresh_token = store.get(REFRESH_COOKIE)?.value;
  return access_token && refresh_token ? { access_token, refresh_token } : null;
}
