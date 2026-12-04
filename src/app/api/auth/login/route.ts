import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import bcrypt from 'bcryptjs';
import { prisma, checkDatabaseConnection } from '@/lib/db';
import { USER_SESSION_COOKIE, signUnifiedSession } from '@/lib/auth/unifiedSession';
import type { PlatformRole } from '@/lib/rbac';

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
    if (!dbHealth.connected) {
      return NextResponse.json(
        { error: 'Authentication service unavailable until PostgreSQL / Supabase DATABASE_URL is configured.' },
        { status: 503 }
      );
    }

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
  } catch (err) {
    console.error('Login API Error:', err);
    return NextResponse.json(
      { error: 'Unable to authenticate request.' },
      { status: 500 }
    );
  }
}
