import { currentPortal, getFullyAuthenticatedIdentity, resolveSupabaseUser } from '@/lib/supabase/session';
import { isAdminRole, type UnifiedUserSession } from '@/lib/rbac';

export async function getServerUnifiedSession(): Promise<UnifiedUserSession | null> {
  const user = await getFullyAuthenticatedIdentity();
  const session = user ? await resolveSupabaseUser(user) : null;
  if (!session || (await currentPortal()) === 'admin') return session;
  // Admin rights exist only in the admin portal, after its authenticator code.
  return { ...session, roles: session.roles.filter((role) => !isAdminRole([role])) };
}
