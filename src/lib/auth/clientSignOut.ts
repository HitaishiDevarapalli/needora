'use client';

import { turnPushOff } from '@/components/app/push';
import { clearCachedAccount } from '@/lib/storage';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser';

/**
 * Clears Needora server cookies, Supabase browser session, and cached account state,
 * then navigates cleanly to the requested path.
 */
export async function performClientSignOut(redirectTo = '/login'): Promise<void> {
  await turnPushOff().catch(() => null);
  try {
    await fetch('/api/auth/session', { method: 'DELETE' });
  } catch {
    // Continue clearing client auth state even if network request fails.
  }
  try {
    await getSupabaseBrowserClient()?.auth.signOut({ scope: 'local' });
  } catch {
    // Ignore Supabase client cleanup errors.
  }
  clearCachedAccount();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('needora_auth_update'));
    window.location.assign(redirectTo);
  }
}
