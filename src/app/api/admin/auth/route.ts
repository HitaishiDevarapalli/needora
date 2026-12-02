import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma, checkDatabaseConnection } from '@/lib/db';
import { ADMIN_COOKIE_NAME, getServerAdminSession, signAdminToken } from '@/lib/admin/session';
import { AdminRoleKey, ROLE_ALLOWED_MODULES } from '@/lib/admin/rbac';

export const dynamic = 'force-dynamic';

const loginSchema = z.object({
  email: z.string().email().optional().or(z.literal('')),
  password: z.string().optional().or(z.literal('')),
  accessCode: z.string().optional().or(z.literal('')),
  requestedRole: z
    .enum(['super_admin', 'admin', 'moderator', 'content_manager', 'verification_manager'])
    .optional(),
});

function normalizeRole(roleName?: string | null): AdminRoleKey {
  if (!roleName) return 'admin';
  const r = roleName.toLowerCase().trim();
  if (r === 'super_admin' || r === 'superadmin') return 'super_admin';
  if (r === 'administrator' || r === 'admin') return 'admin';
  if (r === 'moderator') return 'moderator';
  if (r === 'content_manager') return 'content_manager';
  if (r === 'verification_manager') return 'verification_manager';
  return 'admin';
}

export async function GET() {
  const session = getServerAdminSession();
  const dbHealth = await checkDatabaseConnection();

  if (!session) {
    return NextResponse.json({
      authenticated: false,
      dbConnected: dbHealth.connected,
      session: null,
      allowedModules: [],
    });
  }

  return NextResponse.json({
    authenticated: true,
    dbConnected: dbHealth.connected,
    session,
    allowedModules: ROLE_ALLOWED_MODULES[session.role] || [],
  });
}

export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const parsed = loginSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid login payload' }, { status: 400 });
    }

    const { email, password, accessCode, requestedRole } = parsed.data;
    const dbHealth = await checkDatabaseConnection();

    let authenticatedUser: {
      userId: string;
      name: string;
      email: string;
      role: AdminRoleKey;
    } | null = null;

    if (dbHealth.connected && email) {
      const user = await prisma.user.findUnique({
        where: { email: email.toLowerCase() },
        include: {
          roles: {
            include: { role: true },
          },
        },
      });

      if (user && user.status === 'active') {
        const adminRoleRecord = user.roles.find((ur) =>
          ['super_admin', 'administrator', 'admin', 'moderator', 'content_manager', 'verification_manager'].includes(
            ur.role.name.toLowerCase()
          )
        );

        if (adminRoleRecord) {
          const passwordValid =
            user.passwordHash && password ? await bcrypt.compare(password, user.passwordHash) : false;
          const expectedServerCode = process.env.ADMIN_ACCESS_CODE;
          const accessCodeValid = Boolean(expectedServerCode && accessCode === expectedServerCode);

          if (passwordValid || accessCodeValid) {
            authenticatedUser = {
              userId: user.id,
              name: user.name,
              email: user.email,
              role: normalizeRole(adminRoleRecord.role.name),
            };
          } else {
            return NextResponse.json(
              { error: 'Invalid admin password or access code.' },
              { status: 401 }
            );
          }
        } else {
          return NextResponse.json(
            { error: 'Your account does not hold an authorized Needora Admin role.' },
            { status: 403 }
          );
        }
      }
    }

    // Server-verified access when database is not yet seeded or using configured server ADMIN_ACCESS_CODE
    if (!authenticatedUser) {
      const configuredCode = process.env.ADMIN_ACCESS_CODE;
      if (configuredCode) {
        if (accessCode !== configuredCode) {
          return NextResponse.json({ error: 'Invalid Admin Access Code.' }, { status: 401 });
        }
      } else if (dbHealth.connected) {
        // Connected DB with no matching admin user & no server access code: require valid account unless initial setup
        const totalAdmins = await prisma.userRole.count({
          where: {
            role: {
              name: { in: ['super_admin', 'administrator', 'admin'] },
            },
          },
        });
        if (totalAdmins > 0) {
          return NextResponse.json(
            { error: 'Sign in with an authorized Needora Admin email and password.' },
            { status: 401 }
          );
        }
      }

      // Clean initial setup session when DB is unconfigured/unseeded
      if (!accessCode || accessCode.trim().length < 4) {
        return NextResponse.json(
          { error: 'Please enter a valid admin passcode (at least 4 characters).' },
          { status: 400 }
        );
      }

      authenticatedUser = {
        userId: 'needora-admin-session',
        name: email ? email.split('@')[0] : 'Needora Operations Admin',
        email: email || 'admin@needora.in',
        role: requestedRole || 'super_admin',
      };
    }

    const token = signAdminToken({
      ...authenticatedUser,
      exp: Date.now() + 1000 * 60 * 60 * 12, // 12h session
    });

    if (dbHealth.connected) {
      try {
        await prisma.auditLog.create({
          data: {
            actorId:
              authenticatedUser.userId === 'needora-admin-session'
                ? null
                : authenticatedUser.userId,
            action: 'admin_login',
            entityType: 'admin_session',
            entityId: authenticatedUser.email,
            metadata: { role: authenticatedUser.role },
          },
        });
      } catch {
        // Do not fail login if audit log insert hits optional FK constraint
      }
    }

    const cookieStore = cookies();
    cookieStore.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 12,
    });

    return NextResponse.json({
      authenticated: true,
      dbConnected: dbHealth.connected,
      session: authenticatedUser,
      allowedModules: ROLE_ALLOWED_MODULES[authenticatedUser.role],
    });
  } catch {
    return NextResponse.json({ error: 'Authentication service error.' }, { status: 500 });
  }
}

export async function DELETE() {
  const session = getServerAdminSession();
  const dbHealth = await checkDatabaseConnection();

  if (session && dbHealth.connected) {
    try {
      await prisma.auditLog.create({
        data: {
          actorId: session.userId === 'needora-admin-session' ? null : session.userId,
          action: 'admin_logout',
          entityType: 'admin_session',
          entityId: session.email,
        },
      });
    } catch {
      // Ignore optional audit failure on logout
    }
  }

  const cookieStore = cookies();
  cookieStore.delete(ADMIN_COOKIE_NAME);
  return NextResponse.json({ authenticated: false });
}
