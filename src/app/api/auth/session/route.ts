import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma, checkDatabaseConnection } from '@/lib/db';
import {
  USER_SESSION_COOKIE,
  getServerUnifiedSession,
  signUnifiedSession,
} from '@/lib/auth/unifiedSession';
import { PlatformRole, UnifiedUserSession } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

const authBodySchema = z.object({
  mode: z.enum(['login', 'signup']).default('login'),
  name: z.string().optional(),
  email: z.string().email(),
  phone: z.string().optional(),
  password: z.string().min(4),
});

async function resolveUserSessionFromDb(userId: string): Promise<UnifiedUserSession | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      roles: { include: { role: true } },
      businesses: {
        where: { deletedAt: null },
        select: { id: true, businessType: true, status: true, verified: true, kycStatus: true },
      },
    },
  });
  if (!user) return null;

  const roles: PlatformRole[] = Array.from(
    new Set([
      'customer' as PlatformRole,
      ...user.roles.map((ur) => ur.role.name as PlatformRole),
    ])
  );

  const retailerBiz = user.businesses.find(
    (b) => b.businessType === 'retailer' || b.businessType === 'both'
  );
  const serviceBiz = user.businesses.find(
    (b) => b.businessType === 'service' || b.businessType === 'both'
  );

  const mapBizStatus = (
    b?: { status: string; verified: boolean }
  ): UnifiedUserSession['retailerStatus'] => {
    if (!b) return 'none';
    if (b.status === 'suspended') return 'suspended';
    if (b.status === 'rejected') return 'rejected';
    if (b.status === 'active' && b.verified) return 'approved';
    return 'pending';
  };

  return {
    userId: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone || '',
    roles,
    retailerStatus: mapBizStatus(retailerBiz),
    serviceStatus: mapBizStatus(serviceBiz),
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  };
}

export async function GET() {
  const existing = getServerUnifiedSession();
  const dbHealth = await checkDatabaseConnection();

  if (!existing) {
    return NextResponse.json({
      authenticated: false,
      dbConnected: dbHealth.connected,
      session: null,
    });
  }

  // Refresh live role & partner approval statuses from DB whenever connected
  if (dbHealth.connected && existing.userId !== 'setup-customer') {
    const fresh = await resolveUserSessionFromDb(existing.userId);
    if (fresh) {
      const token = signUnifiedSession(fresh);
      cookies().set(USER_SESSION_COOKIE, token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: 60 * 60 * 24 * 7,
      });
      return NextResponse.json({
        authenticated: true,
        dbConnected: true,
        session: fresh,
      });
    }
  }

  return NextResponse.json({
    authenticated: true,
    dbConnected: dbHealth.connected,
    session: existing,
  });
}

export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const parsed = authBodySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Please provide a valid email and password.' }, { status: 400 });
    }

    const { mode, name, email, phone, password } = parsed.data;
    const cleanEmail = email.toLowerCase().trim();
    const cleanPhone = phone?.replace(/\D/g, '').slice(-10) || undefined;
    const dbHealth = await checkDatabaseConnection();

    let sessionPayload: UnifiedUserSession;

    if (dbHealth.connected) {
      // Every user starts as a single Customer account (no duplicate user per phone/email)
      let existingUser = await prisma.user.findFirst({
        where: {
          OR: [
            { email: cleanEmail },
            ...(cleanPhone ? [{ phone: cleanPhone }] : []),
          ],
        },
      });

      if (mode === 'signup') {
        if (existingUser) {
          return NextResponse.json(
            { error: 'An account with this email or mobile number already exists. Please sign in.' },
            { status: 409 }
          );
        }

        const hash = await bcrypt.hash(password, 10);
        const customerRole = await prisma.role.upsert({
          where: { name: 'customer' },
          create: { name: 'customer', description: 'Needora Customer Account' },
          update: {},
        });

        existingUser = await prisma.user.create({
          data: {
            name: (name || cleanEmail.split('@')[0]).trim(),
            email: cleanEmail,
            phone: cleanPhone || null,
            passwordHash: hash,
            status: 'active',
            profile: {
              create: {
                username: `${cleanEmail.split('@')[0].replace(/[^a-z0-9]/g, '')}_${Math.floor(
                  1000 + Math.random() * 9000
                )}`,
                city: 'Vijayawada',
                preferredLanguage: 'English',
              },
            },
            roles: {
              create: { roleId: customerRole.id },
            },
          },
        });
      } else {
        if (!existingUser) {
          return NextResponse.json({ error: 'No account found with that email.' }, { status: 401 });
        }
        if (existingUser.status !== 'active') {
          return NextResponse.json({ error: 'Account is suspended or inactive.' }, { status: 403 });
        }
        const ok = existingUser.passwordHash
          ? await bcrypt.compare(password, existingUser.passwordHash)
          : false;
        if (!ok) {
          return NextResponse.json({ error: 'Incorrect password.' }, { status: 401 });
        }
      }

      const resolved = await resolveUserSessionFromDb(existingUser.id);
      if (!resolved) {
        return NextResponse.json({ error: 'Unable to load customer profile.' }, { status: 500 });
      }
      sessionPayload = resolved;
    } else {
      // Unconfigured DB setup fallback (never bypasses real DB when connected)
      sessionPayload = {
        userId: 'setup-customer',
        name: (name || cleanEmail.split('@')[0]).trim(),
        email: cleanEmail,
        phone: cleanPhone || '',
        roles: ['customer'],
        retailerStatus: 'none',
        serviceStatus: 'none',
        exp: Date.now() + 1000 * 60 * 60 * 24,
      };
    }

    const token = signUnifiedSession(sessionPayload);
    cookies().set(USER_SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });

    return NextResponse.json({
      authenticated: true,
      dbConnected: dbHealth.connected,
      session: sessionPayload,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: 'Authentication failed.', details: err?.message },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  cookies().delete(USER_SESSION_COOKIE);
  return NextResponse.json({ authenticated: false });
}
