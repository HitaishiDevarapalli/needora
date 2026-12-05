import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/db';
import {
  ADMIN_COOKIE_NAME,
  MFA_COOKIE_NAME,
  USER_SESSION_COOKIE,
} from '@/lib/auth/edgeSession';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get('authorization');
    const token = authHeader?.replace('Bearer ', '');

    if (token) {
      try {
        await prisma.userSession.updateMany({
          where: { token },
          data: { revokedAt: new Date() },
        });
      } catch {
        // Non-fatal if Prisma DB is not connected
      }
    }

    const store = cookies();
    for (const name of [USER_SESSION_COOKIE, ADMIN_COOKIE_NAME, MFA_COOKIE_NAME]) {
      store.set(name, '', {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: 0,
      });
    }

    return NextResponse.json({ success: true, loggedOut: true, message: 'Signed out across all Needora portals.' });
  } catch {
    return NextResponse.json({ error: 'Failed to log out cleanly.' }, { status: 500 });
  }
}
