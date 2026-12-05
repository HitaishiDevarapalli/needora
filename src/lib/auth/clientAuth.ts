'use client';

import { getSupabaseBrowserClient } from '@/lib/supabase/browser';
import type { PlatformRole } from '@/lib/rbac';

export async function switchActivePortalRole(targetRole: PlatformRole): Promise<{
  ok: boolean;
  redirectTo?: string;
  requiresMfa?: boolean;
  error?: string;
}> {
  try {
    const res = await fetch('/api/auth/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'switch_role', requestedRole: targetRole }),
    });
    const json = await res.json();
    if (!res.ok) {
      return {
        ok: false,
        requiresMfa: Boolean(json.requiresMfa),
        redirectTo: json.redirectTo,
        error: json.error || 'Unable to switch role.',
      };
    }
    return { ok: true, redirectTo: json.redirectTo || '/customer' };
  } catch {
    return { ok: false, error: 'Network error while switching portal role.' };
  }
}

export async function logoutAllPortals(redirectTo = '/auth/login'): Promise<void> {
  try {
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
  } catch {
    // Ignore client auth signout errors
  }

  await Promise.all([
    fetch('/api/auth/session', { method: 'DELETE' }).catch(() => {}),
    fetch('/api/admin/auth', { method: 'DELETE' }).catch(() => {}),
    fetch('/api/auth/logout', { method: 'POST' }).catch(() => {}),
  ]);

  try {
    localStorage.removeItem('needora_admin_email_v35');
    localStorage.removeItem('needora_session_v35');
    localStorage.removeItem('needora_current_user');
    sessionStorage.clear();
  } catch {
    // Ignore storage cleanup errors
  }

  window.dispatchEvent(new Event('needora_storage_update'));
  window.location.href = redirectTo;
}

export async function startGoogleOAuthLogin(
  portal: 'customer' | 'retailer_partner' | 'service_provider' | 'admin' = 'customer',
  nextPath?: string
): Promise<{ started: boolean; error?: string }> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return {
      started: false,
      error: 'Google OAuth requires NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.',
    };
  }

  const params = new URLSearchParams({ portal });
  if (nextPath) params.set('next', nextPath);

  const redirectTo = `${window.location.origin}/auth/callback?${params.toString()}`;
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      queryParams: {
        prompt: portal === 'admin' ? 'select_account' : 'consent',
      },
    },
  });

  if (error) {
    return { started: false, error: error.message };
  }
  return { started: true };
}
