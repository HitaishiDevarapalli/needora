import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { AdminRoleKey } from '@/lib/admin/rbac';

export interface AdminSessionPayload {
  userId: string;
  name: string;
  email: string;
  role: AdminRoleKey;
  exp: number;
}

export async function getServerAdminSession(): Promise<AdminSessionPayload | null> {
  const user = await getServerUnifiedSession();
  const adminRoles: AdminRoleKey[] = ['super_admin', 'admin', 'moderator', 'content_manager', 'verification_manager'];
  const role = adminRoles.find(candidate => user?.roles.includes(candidate));
  if (user && role) {
    return { userId: user.userId, name: user.name, email: user.email, role, exp: user.exp };
  }
  return null;
}
