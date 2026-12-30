import { getSupabaseIdentity, isAdminMfaVerified, readSessionTokens, resolveSupabaseUser } from '@/lib/supabase/session';
import { AdminRoleKey } from '@/lib/admin/rbac';

export interface AdminSessionPayload {
  userId: string;
  name: string;
  email: string;
  role: AdminRoleKey;
  exp: number;
}

export async function getServerAdminSession(): Promise<AdminSessionPayload | null> {
  const identity = await getSupabaseIdentity();
  const token = (await readSessionTokens())?.access_token || '';
  if (!identity || !token || !isAdminMfaVerified(identity, token)) {
    return null;
  }
  const user = await resolveSupabaseUser(identity);
  const adminRoles: AdminRoleKey[] = ['super_admin', 'admin', 'moderator', 'content_manager', 'verification_manager'];
  const role = adminRoles.find(candidate => user?.roles.includes(candidate));
  if (user && role) {
    return { userId: user.userId, name: user.name, email: user.email, role, exp: user.exp };
  }
  return null;
}
