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
import {
  isSupabaseAuthConfigured,
  loginWithSupabase,
  resolveSupabaseUnifiedSession,
  signupCustomerWithSupabase,
} from '@/lib/auth/supabaseFallbackAuth';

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
    try {
      const fresh = await resolveUserSessionFromDb(existing.userId);
      if (fresh) {
        const token = signUnifiedSession(fresh);
        if (token) {
          cookies().set(USER_SESSION_COOKIE, token, {
            httpOnly: true,
            sameSite: 'lax',
            secure: process.env.NODE_ENV === 'production',
            path: '/',
            maxAge: 60 * 60 * 24 * 7,
          });
        }
        return NextResponse.json({
          authenticated: true,
          dbConnected: true,
          session: fresh,
        });
      }
    } catch {
      // Fall back to Supabase customer resolution when Prisma tables are not in the target DB
    }
  }

  if (isSupabaseAuthConfigured()) {
    const freshSupa = await resolveSupabaseUnifiedSession(
      existing.userId,
      existing.email,
      existing.name,
      existing.phone
    );
    if (freshSupa) {
      return NextResponse.json({
        authenticated: true,
        dbConnected: true,
        session: freshSupa,
      });
    }
  }

  return NextResponse.json({
    authenticated: true,
    dbConnected: dbHealth.connected || isSupabaseAuthConfigured(),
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
    const supabaseReady = isSupabaseAuthConfigured();

    let sessionPayload: UnifiedUserSession | null = null;
    let prismaSuccess = false;

    if (dbHealth.connected) {
      try {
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
        prismaSuccess = true;
      } catch (prismaErr: any) {
        // Fallback to Supabase Auth + public.customers if Prisma "users" table is not initialized in Supabase
        if (!supabaseReady) {
          throw prismaErr;
        }
      }
    }

    if (!prismaSuccess) {
      if (!supabaseReady) {
        return NextResponse.json(
          {
            error:
              'Database not connected yet: add NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY & SESSION_SECRET in Vercel Settings -> Environment Variables and Redeploy.',
            dbConnected: false,
          },
          { status: 503 }
        );
      }

      const supaResult =
        mode === 'signup'
          ? await signupCustomerWithSupabase({
              name: (name || cleanEmail.split('@')[0]).trim(),
              email: cleanEmail,
              phone: cleanPhone,
              password,
            })
          : await loginWithSupabase({ email: cleanEmail, password });

      if (supaResult.error || !supaResult.session) {
        return NextResponse.json(
          { error: supaResult.error || 'Authentication failed.' },
          { status: supaResult.status || 400 }
        );
      }
      sessionPayload = supaResult.session;
    }

    if (!sessionPayload) {
      return NextResponse.json({ error: 'Unable to initialize session.' }, { status: 500 });
    }

    const token = signUnifiedSession(sessionPayload);
    if (!token) {
      return NextResponse.json(
        { error: 'SESSION_SECRET is not configured in Vercel Environment Variables.' },
        { status: 503 }
      );
    }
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
