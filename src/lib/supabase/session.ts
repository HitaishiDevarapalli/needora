import { cookies, headers } from 'next/headers';
import type { Session, User } from '@supabase/supabase-js';
import { chosenId, currentBusiness } from './ownBusiness';
import { createSupabaseAuthClient, getSupabaseServiceClient } from './server';
import type { UnifiedUserSession, PlatformRole } from '@/lib/rbac';
import { PORTAL_HEADER, asPortal, portalCookie, type Portal } from '@/lib/auth/portal';

const ACCESS_COOKIE = 'needora_supabase_access';
const REFRESH_COOKIE = 'needora_supabase_refresh';

const PERSISTENCE_COOKIE = 'needora_auth_persistence';

/** Which sign-in this request uses. The proxy sets the header; elsewhere it is the customer's. */
export async function currentPortal(): Promise<Portal> {
  return asPortal((await headers()).get(PORTAL_HEADER));
}
async function cookieNames(portal?: Portal) {
  const chosen = portal || (await currentPortal());
  return { access: portalCookie(ACCESS_COOKIE, chosen), refresh: portalCookie(REFRESH_COOKIE, chosen), persistence: portalCookie(PERSISTENCE_COOKIE, chosen) };
}

const IDENTITY_CACHE_TTL_MS = 15_000;
const identityCache = new Map<string, { user: User; expiresAt: number }>();
const profileCache = new Map<string, { session: UnifiedUserSession; expiresAt: number }>();

/** After a business is added, turned on or off, or a name or photo changes, the next request reads it afresh. */
export const forgetProfile = (userId: string) => clearServerCaches(undefined, userId);

function clearServerCaches(token?: string, userId?: string) {
  if (token) identityCache.delete(token.slice(-32));
  if (userId) for (const key of profileCache.keys()) if (key.startsWith(userId)) profileCache.delete(key);
}

export async function saveSupabaseSession(session: Session, rememberMe?: boolean, portal?: Portal) {
  const names = await cookieNames(portal);
  clearServerCaches(session.access_token, session.user?.id);
  const store = await cookies();
  const options = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/' };
  const persistent = rememberMe ?? (store.get(names.persistence)?.value !== 'session');
  store.set(names.persistence, persistent ? 'persistent' : 'session', { ...options, ...(persistent ? { maxAge: 60 * 60 * 24 * 30 } : {}) });
  store.set(names.access, session.access_token, { ...options, ...(persistent ? { maxAge: session.expires_in } : {}) });
  store.set(names.refresh, session.refresh_token, { ...options, ...(persistent ? { maxAge: 60 * 60 * 24 * 30 } : {}) });
}

export async function clearSupabaseSession() {
  const names = await cookieNames();
  const store = await cookies();
  const token = store.get(names.access)?.value;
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
  store.delete(names.access);
  store.delete(names.refresh);
  store.delete('needora_user_session');
  store.delete('needora_admin_session');
  store.delete('needora_active_role');
  store.delete(names.persistence);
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
  const names = await cookieNames();
  const user = await getSupabaseIdentity();
  const store = await cookies();
  const token = store.get(names.access)?.value;
  if (!user || !token) return null;
  // The admin portal always needs the authenticator code.
  if ((await currentPortal()) === 'admin' && !isAdminMfaVerified(user, token)) return null;
  return user;
}

export async function getSupabaseUserClient() {
  const names = await cookieNames();
  const client = createSupabaseAuthClient();
  if (!client) return null;
  const store = await cookies();
  const accessToken = store.get(names.access)?.value;
  const refreshToken = store.get(names.refresh)?.value;
  if (!accessToken || !refreshToken) return null;
  const { data, error } = await client.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
  if (error || !data.session) return null;
  await saveSupabaseSession(data.session);
  return client;
}

export async function getSupabaseIdentity(): Promise<User | null> {
  const names = await cookieNames();
  const client = createSupabaseAuthClient();
  if (!client) return null;
  const store = await cookies();
  const accessToken = store.get(names.access)?.value;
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
  const refreshToken = store.get(names.refresh)?.value;
  if (!refreshToken) return null;
  const { data, error } = await client.auth.refreshSession({ refresh_token: refreshToken });
  if (error || !data.session) return null;
  await saveSupabaseSession(data.session);
  // Ask for the full user: the admin check needs the authenticator details, which a renewal can leave out.
  const fresh = await client.auth.getUser(data.session.access_token);
  return fresh.data.user || data.user;
}

export async function resolveSupabaseUser(user: User): Promise<UnifiedUserSession | null> {
  const cacheKey = `${user.id}:${await chosenId()}`;
  const cached = profileCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.session;
  }
  const client = getSupabaseServiceClient();
  if (!client) return null;
  const [customer, business, admin] = await Promise.all([
    client.from('customers').select('full_name, avatar_url, mobile_number, state, preferred_language, is_profile_completed, is_active, is_deleted').eq('id', user.id).maybeSingle(),
    currentBusiness(client, user.id),
    client.from('admin_users').select('full_name, is_active, role_key').eq('user_id', user.id).maybeSingle(),
  ]);
  for (const result of [customer, business, admin]) {
    if (result.error) throw result.error;
  }
  if (customer.data && (!customer.data.is_active || customer.data.is_deleted)) return null;
  const retailer = { data: business.current?.products };
  const provider = { data: business.current?.services };
  const roles: PlatformRole[] = ['customer'];
  if (business.all.some((item) => item.products)) roles.push('retailer_partner');
  if (business.all.some((item) => item.services)) roles.push('service_partner');
  const adminRoles: PlatformRole[] = ['super_admin', 'admin', 'moderator', 'content_manager', 'verification_manager'];
  if (admin.data?.is_active && adminRoles.includes(admin.data.role_key)) roles.push(admin.data.role_key);
  const resolved: UnifiedUserSession = {
    userId: user.id,
    name: customer.data?.full_name || admin.data?.full_name || user.user_metadata.full_name || '',
    email: user.email || '',
    emailVerified: Boolean(user.email_confirmed_at),
    phone: customer.data?.mobile_number || user.phone || '',
    avatarUrl: customer.data?.avatar_url || undefined,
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
  profileCache.set(cacheKey, { session: resolved, expiresAt: Date.now() + IDENTITY_CACHE_TTL_MS });
  return resolved;
}

/** The signed-in browser's own tokens, for the few calls Supabase only accepts from the person themselves. */
export async function readSessionTokens() {
  const names = await cookieNames();
  const store = await cookies();
  const access_token = store.get(names.access)?.value;
  const refresh_token = store.get(names.refresh)?.value;
  return access_token && refresh_token ? { access_token, refresh_token } : null;
}
