import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import bcrypt from 'bcryptjs';
import { prisma, checkDatabaseConnection } from '@/lib/db';
import { USER_SESSION_COOKIE, signUnifiedSession } from '@/lib/auth/unifiedSession';
import type { PlatformRole } from '@/lib/rbac';
import { isSupabaseAuthConfigured, loginWithSupabase } from '@/lib/auth/supabaseFallbackAuth';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password, rememberMe } = body;

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email/mobile and password are required.' },
        { status: 400 }
      );
    }

    const dbHealth = await checkDatabaseConnection();
    const supabaseReady = isSupabaseAuthConfigured();

    if (!dbHealth.connected && !supabaseReady) {
      return NextResponse.json(
        { error: 'Authentication service unavailable until Supabase / DATABASE_URL env vars are configured in Vercel.' },
        { status: 503 }
      );
    }

    if (dbHealth.connected) {
      try {
        const cleanIdentifier = String(email).toLowerCase().trim();
        const user = await prisma.user.findFirst({
          where: {
            OR: [{ email: cleanIdentifier }, { phone: cleanIdentifier.replace(/\D/g, '') }],
          },
          include: {
            profile: true,
            roles: { include: { role: true } },
            businesses: { where: { deletedAt: null }, select: { businessType: true, status: true, verified: true } },
          },
        });

        if (!user || !user.passwordHash) {
          return NextResponse.json({ error: 'Invalid credentials.' }, { status: 401 });
        }

        if (user.status !== 'active') {
          return NextResponse.json({ error: 'Account is suspended or inactive.' }, { status: 403 });
        }

        const isMatch = await bcrypt.compare(String(password), user.passwordHash);
        if (!isMatch) {
          return NextResponse.json({ error: 'Invalid credentials.' }, { status: 401 });
        }

        const roles: PlatformRole[] = Array.from(
          new Set(['customer' as PlatformRole, ...user.roles.map((r) => r.role.name as PlatformRole)])
        );

        const ttlMs = rememberMe ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000;
        const sessionToken = 'SES_' + crypto.randomUUID();

        await prisma.userSession.create({
          data: {
            userId: user.id,
            token: sessionToken,
            expiresAt: new Date(Date.now() + ttlMs),
          },
        });

        const signedCookie = signUnifiedSession({
          userId: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone || '',
          roles,
          retailerStatus: user.businesses.some((b) => b.businessType === 'retailer' && b.verified)
            ? 'approved'
            : user.businesses.some((b) => b.businessType === 'retailer')
              ? 'pending'
              : 'none',
          serviceStatus: user.businesses.some((b) => b.businessType === 'service' && b.verified)
            ? 'approved'
            : user.businesses.some((b) => b.businessType === 'service')
              ? 'pending'
              : 'none',
          exp: Date.now() + ttlMs,
        });

        if (!signedCookie) {
          return NextResponse.json({ error: 'SESSION_SECRET is not configured in Vercel.' }, { status: 503 });
        }

        cookies().set(USER_SESSION_COOKIE, signedCookie, {
          httpOnly: true,
          sameSite: 'lax',
          secure: process.env.NODE_ENV === 'production',
          path: '/',
          maxAge: Math.floor(ttlMs / 1000),
        });

        return NextResponse.json({
          success: true,
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            username: user.profile?.username,
            role: user.roles[0]?.role.name || 'customer',
          },
        });
      } catch (prismaErr) {
        if (!supabaseReady) throw prismaErr;
      }
    }

    const supaRes = await loginWithSupabase({ email: String(email), password: String(password) });
    if (supaRes.error || !supaRes.session) {
      return NextResponse.json(
        { error: supaRes.error || 'Invalid credentials.' },
        { status: supaRes.status || 401 }
      );
    }

    const ttlSec = rememberMe ? 30 * 24 * 60 * 60 : 24 * 60 * 60;
    const signedCookie = signUnifiedSession({ ...supaRes.session, exp: Date.now() + ttlSec * 1000 });
    if (!signedCookie) {
      return NextResponse.json({ error: 'SESSION_SECRET is not configured in Vercel.' }, { status: 503 });
    }
    cookies().set(USER_SESSION_COOKIE, signedCookie, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: ttlSec,
    });

    return NextResponse.json({
      success: true,
      user: {
        id: supaRes.session.userId,
        name: supaRes.session.name,
        email: supaRes.session.email,
        phone: supaRes.session.phone,
        role: supaRes.session.roles[0] || 'customer',
      },
    });
  } catch (err) {
    console.error('Login API Error:', err);
    return NextResponse.json(
      { error: 'Unable to authenticate request.' },
      { status: 500 }
    );
  }
}
