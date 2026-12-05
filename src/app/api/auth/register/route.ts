import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import bcrypt from 'bcryptjs';
import { prisma, checkDatabaseConnection } from '@/lib/db';
import { USER_SESSION_COOKIE, signUnifiedSession } from '@/lib/auth/unifiedSession';
import { isSupabaseAuthConfigured, signupCustomerWithSupabase } from '@/lib/auth/supabaseFallbackAuth';
import type { PlatformRole } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

/**
 * POST /api/auth/register
 * Always creates a 'customer' role ONLY (never accepts role='admin' or self-assigned privileges from client).
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, email, phone, password } = body;

    if (!name || !email || !password) {
      return NextResponse.json(
        { error: 'Name, email, and password are required.' },
        { status: 400 }
      );
    }

    const dbHealth = await checkDatabaseConnection();
    const supabaseReady = isSupabaseAuthConfigured();

    if (!dbHealth.connected && !supabaseReady) {
      return NextResponse.json(
        { error: 'Registration requires Supabase or PostgreSQL database connectivity.' },
        { status: 503 }
      );
    }

    if (supabaseReady && !dbHealth.connected) {
      const sbRes = await signupCustomerWithSupabase({
        name: String(name).trim(),
        email: String(email).toLowerCase().trim(),
        phone: phone ? String(phone).trim() : undefined,
        password: String(password),
      });
      if (sbRes.error || !sbRes.session) {
        return NextResponse.json(
          { error: sbRes.error || 'Registration failed.' },
          { status: sbRes.status || 400 }
        );
      }

      cookies().set(USER_SESSION_COOKIE, signUnifiedSession(sbRes.session), {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: 60 * 60 * 24 * 7,
      });

      return NextResponse.json(
        {
          success: true,
          user: {
            id: sbRes.session.userId,
            name: sbRes.session.name,
            email: sbRes.session.email,
            phone: sbRes.session.phone,
            role: 'customer',
          },
          redirectTo: '/customer',
          message: 'Registration successful.',
        },
        { status: 201 }
      );
    }

    const cleanEmail = String(email).toLowerCase().trim();
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ email: cleanEmail }, ...(phone ? [{ phone: String(phone).trim() }] : [])],
      },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: 'An account with this email or phone already exists.' },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const username =
      cleanEmail.split('@')[0].replace(/[^a-z0-9_]/g, '') + '_' + Math.floor(100 + Math.random() * 900);

    // Enforce default 'customer' role strictly — ignore any client-supplied privilege escalation field
    const assignedRole: PlatformRole = 'customer';

    const newUser = await prisma.$transaction(async (tx) => {
      let roleRecord = await tx.role.findUnique({ where: { name: assignedRole } });
      if (!roleRecord) {
        roleRecord = await tx.role.create({
          data: { name: assignedRole, description: 'customer platform role' },
        });
      }

      return tx.user.create({
        data: {
          name: String(name).trim(),
          email: cleanEmail,
          phone: phone ? String(phone).trim() : null,
          passwordHash,
          authProvider: 'credentials',
          status: 'active',
          profile: {
            create: {
              username,
              preferredLanguage: 'English',
            },
          },
          roles: {
            create: { roleId: roleRecord.id },
          },
        },
        include: {
          profile: true,
        },
      });
    });

    const signed = signUnifiedSession({
      userId: newUser.id,
      name: newUser.name,
      email: newUser.email,
      phone: newUser.phone || '',
      roles: ['customer'],
      activeRole: 'customer',
      accountStatus: 'active',
      mobileVerified: false,
      authMethod: 'email_password',
      retailerStatus: 'none',
      serviceStatus: 'none',
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
    });

    cookies().set(USER_SESSION_COOKIE, signed, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });

    return NextResponse.json(
      {
        success: true,
        user: {
          id: newUser.id,
          name: newUser.name,
          email: newUser.email,
          phone: newUser.phone,
          username: newUser.profile?.username,
          role: 'customer',
        },
        redirectTo: '/customer',
        message: 'Registration successful.',
      },
      { status: 201 }
    );
  } catch (err: any) {
    console.error('Register error:', err);
    return NextResponse.json({ error: 'Failed to create customer account.' }, { status: 500 });
  }
}
