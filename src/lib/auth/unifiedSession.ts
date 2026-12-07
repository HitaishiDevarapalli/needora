import { getFullyAuthenticatedIdentity, resolveSupabaseUser } from '@/lib/supabase/session';
import type { UnifiedUserSession } from '@/lib/rbac';

export async function getServerUnifiedSession(): Promise<UnifiedUserSession | null> {
  const user = await getFullyAuthenticatedIdentity();
  return user ? resolveSupabaseUser(user) : null;
}
