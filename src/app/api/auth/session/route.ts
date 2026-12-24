import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { createSupabaseAuthClient, getSupabaseServiceClient } from '@/lib/supabase/server';
import { clearSupabaseSession, isAdminMfaVerified, resolveSupabaseUser, saveSupabaseSession } from '@/lib/supabase/session';
import { checkDatabaseConnection } from '@/lib/db';
import { isValidPersonName } from '@/lib/trValidation';
import { isRegistrationEmailAllowed, isStrongPassword } from '@/lib/auth/validation';

export const dynamic = 'force-dynamic';

const credentialsSchema = z.object({
  mode: z.enum(['login', 'signup']).default('login'),
  loginBoard: z.enum(['customer', 'retailer', 'service', 'admin']).optional(),
  email: z.string().trim().email().optional(),
  phone: z.string().regex(/^\+?[0-9]{10,15}$/).optional(),
  rememberMe: z.boolean().optional(),
  password: z.string().min(6).max(128),
  name: z.string().trim().min(2).max(100).optional(),
}).superRefine((value, context) => {
  if (!value.email && !(value.mode === 'login' && value.phone)) {
    context.addIssue({ code: 'custom', message: 'Enter a valid email address.', path: ['email'] });
  }
  if (value.mode === 'signup') {
    if (!value.email || !isRegistrationEmailAllowed(value.email)) {
      context.addIssue({ code: 'custom', message: 'Use an email address without numbers.', path: ['email'] });
    }
    if (!value.name || !isValidPersonName(value.name)) {
      context.addIssue({ code: 'custom', message: 'Use a name with letters, spaces, apostrophes, or hyphens only.', path: ['name'] });
    }
    if (!isStrongPassword(value.password)) {
      context.addIssue({
        code: 'custom',
        message: 'Use at least 8 characters with uppercase and lowercase letters, a number, and a symbol.',
        path: ['password'],
      });
    }
  }
});

export async function GET(request: Request) {
  try {
    const checkHealth = new URL(request.url).searchParams.get('health') === '1';
    if (checkHealth) {
      const [session, health] = await Promise.all([getServerUnifiedSession(), checkDatabaseConnection()]);
      return NextResponse.json({ authenticated: Boolean(session), dbConnected: health.connected, session });
    }
    const session = await getServerUnifiedSession();
    return NextResponse.json({
      authenticated: Boolean(session),
      dbConnected: Boolean(getSupabaseServiceClient()),
      session,
    });
  } catch {
    return NextResponse.json({ error: 'Unable to verify your session.' }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const auth = createSupabaseAuthClient();
  const database = getSupabaseServiceClient();
  if (!auth || !database) return NextResponse.json({ error: 'Authentication is unavailable.' }, { status: 503 });

  try {
    const body = await request.json();

    if (body?.mode === 'switch_role') {
      const current = await getServerUnifiedSession();
      if (!current) {
        return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
      }
      const target = String(body.requestedRole || 'customer');
      const allowed =
        target === 'customer' ||
        (target === 'retailer_partner' && current.retailerStatus !== 'none') ||
        ((target === 'service_provider' || target === 'service_partner') && current.serviceStatus !== 'none') ||
        (['admin', 'super_admin'].includes(target) &&
          current.roles.some((r) => ['admin', 'super_admin', 'moderator', 'content_manager', 'verification_manager'].includes(r)));

      if (!allowed) {
        return NextResponse.json({ error: `Role "${target}" is not approved on this account.` }, { status: 403 });
      }

      const store = await cookies();
      store.set('needora_active_role', target, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: 60 * 60 * 24 * 7,
      });

      const redirectTo =
        target === 'retailer_partner'
          ? '/retailer'
          : target === 'service_provider' || target === 'service_partner'
            ? '/service-partner'
            : ['admin', 'super_admin'].includes(target)
              ? '/admin'
              : '/customer';
      return NextResponse.json({ authenticated: true, activeRole: target, redirectTo });
    }

    let session;
    if (body.accessToken && body.refreshToken) {
      const { data, error } = await auth.auth.setSession({
        access_token: body.accessToken,
        refresh_token: body.refreshToken,
      });
      if (error || !data.session) return NextResponse.json({ error: 'Invalid or expired session.' }, { status: 401 });
      session = data.session;
    } else {
      const parsed = credentialsSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || 'Provide valid sign-in details.' },
          { status: 400 }
        );
      }
      const credentials = parsed.data;
      const email = credentials.email?.trim().toLowerCase();

      if (credentials.mode === 'signup') {
        const displayName = (credentials.name || email!.split('@')[0] || 'Needora Customer').trim();
        const created = await database.auth.admin.createUser({
          email: email!,
          password: credentials.password,
          email_confirm: true,
          user_metadata: { full_name: displayName },
        });
        if (created.error) {
          const msg = (created.error.message || '').toLowerCase();
          const alreadyExists = msg.includes('already') || msg.includes('exists') || msg.includes('registered');
          if (alreadyExists) {
            return NextResponse.json(
              {
                error: `This user already exists with the email ${email}. Please sign in instead.`,
                code: 'account_already_exists',
                accountExists: true,
              },
              { status: 409 }
            );
          }
          return NextResponse.json(
            { error: created.error.message || 'Unable to create account.' },
            { status: 400 }
          );
        }
        return NextResponse.json(
          {
            authenticated: false,
            signupComplete: true,
            email,
            message: 'Account created! Please sign in to continue.',
          },
          { status: 201 }
        );
      }

      const result = await auth.auth.signInWithPassword(
        email ? { email, password: credentials.password } : { phone: credentials.phone!, password: credentials.password }
      );

      if (result.error) {
        let friendly = result.error.message;
        if (result.error.code === 'email_not_confirmed') {
          friendly = 'Confirm your email using the latest link in your inbox, then continue here.';
        } else if (result.error.code === 'invalid_credentials' || friendly.toLowerCase().includes('invalid login credentials')) {
          friendly = 'Invalid email or password. If you signed in previously with Google or Mobile OTP, use that method or click Forgot Password.';
        }
        return NextResponse.json(
          {
            error: friendly,
            code: result.error.code,
            confirmationRequired: result.error.code === 'email_not_confirmed',
          },
          { status: result.error.status === 429 ? 429 : result.error.code === 'invalid_credentials' ? 401 : 400 }
        );
      }
      if (!result.data.session) {
        return NextResponse.json({
          authenticated: false,
          confirmationRequired: true,
          message: 'Check your email to confirm your account, then sign in.',
        });
      }
      session = result.data.session;
    }

    const { data: identity, error: identityError } = await auth.auth.getUser(session.access_token);
    if (identityError || !identity.user) {
      return NextResponse.json({ error: 'Invalid or expired session.' }, { status: 401 });
    }

    const user = identity.user;
    const resolvedName = String(
      user.user_metadata?.full_name ||
        user.user_metadata?.name ||
        user.email?.split('@')[0] ||
        'Needora Customer'
    ).trim();

    const { error: profileError } = await database.from('customers').upsert(
      {
        id: user.id,
        full_name: resolvedName,
        email: user.email || null,
        is_profile_completed: resolvedName.length >= 2 && resolvedName !== 'Needora Customer',
        mobile_number: user.phone || null,
        mobile_verified: Boolean(user.phone),
      },
      { onConflict: 'id', ignoreDuplicates: true }
    );
    if (profileError) throw profileError;

    // Ensure baseline 'customer' role is always provisioned in public.user_roles
    await database.from('user_roles').upsert(
      {
        user_id: user.id,
        mobile_number: user.phone || null,
        role: 'customer',
        status: 'active',
        notes: 'Verified session sync',
      },
      { onConflict: 'user_id,role', ignoreDuplicates: true }
    );

    const payload = await resolveSupabaseUser(user);
    if (!payload) return NextResponse.json({ error: 'Account is inactive or suspended.' }, { status: 403 });

    const requestedBoard = ['customer', 'retailer', 'service', 'admin'].includes(String(body?.loginBoard || ''))
      ? (String(body.loginBoard) as 'customer' | 'retailer' | 'service' | 'admin')
      : null;

    const adminRoles = ['super_admin', 'admin', 'moderator', 'content_manager', 'verification_manager'];
    const isAdminUser = payload.roles.some((r) => adminRoles.includes(r));
    const hasRetailer = payload.retailerStatus !== 'none';
    const hasService = payload.serviceStatus !== 'none';

    if (requestedBoard === 'admin' && !isAdminUser) {
      return NextResponse.json(
        { error: 'Your account does not have an active admin role.' },
        { status: 403 }
      );
    }

    // Resolve actual role strictly from database records so Service Partners,
    // Retailers, and Admins are never misrouted to the Customer Dashboard.
    const board: 'customer' | 'retailer' | 'service' | 'admin' =
      requestedBoard === 'admin' && isAdminUser
        ? 'admin'
        : requestedBoard === 'retailer' && hasRetailer
          ? 'retailer'
          : requestedBoard === 'service' && hasService
            ? 'service'
            : isAdminUser
              ? 'admin'
              : hasService && !hasRetailer
                ? 'service'
                : hasRetailer
                  ? 'retailer'
                  : 'customer';

    const activeRole =
      board === 'retailer'
        ? 'retailer_partner'
        : board === 'service'
          ? 'service_partner'
          : board === 'admin'
            ? 'admin'
            : 'customer';

    // Map cleanly to user_roles DB CHECK constraint:
    // ('customer', 'retailer_partner', 'service_provider', 'admin', 'super_admin')
    const roleToPersist =
      board === 'admin'
        ? payload.roles.includes('super_admin')
          ? 'super_admin'
          : 'admin'
        : board === 'retailer'
          ? payload.retailerStatus === 'approved'
            ? 'retailer_partner'
            : 'customer'
          : board === 'service'
            ? payload.serviceStatus === 'approved'
              ? 'service_provider'
              : 'customer'
            : 'customer';

    // Only persist active roles the user legitimately holds in the database.
    await database.from('user_roles').upsert(
      {
        user_id: user.id,
        mobile_number: user.phone || null,
        role: roleToPersist,
        status: 'active',
        notes: `Last login via ${board} board (${new Date().toISOString()})`,
      },
      { onConflict: 'user_id,role' }
    );

    const store = await cookies();
    store.set('needora_active_role', activeRole, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });

    const redirectTo =
      board === 'retailer'
        ? '/retailer'
        : board === 'service'
          ? '/service-partner'
          : board === 'admin'
            ? '/admin'
            : '/';

    await saveSupabaseSession(session, typeof body.rememberMe === 'boolean' ? body.rememberMe : undefined);
    if (board === 'admin' && !isAdminMfaVerified(user, session.access_token)) {
      const hasVerifiedTotp = Boolean(
        user.factors?.some((factor) => factor.factor_type === 'totp' && factor.status === 'verified')
      );
      return NextResponse.json({
        authenticated: false,
        mfaRequired: true,
        mfaEnrollRequired: !hasVerifiedTotp,
        redirectTo: hasVerifiedTotp ? '/admin/mfa/verify' : '/admin/mfa/enroll',
      });
    }
    return NextResponse.json({
      authenticated: true,
      dbConnected: true,
      activeRole,
      loginBoard: board,
      redirectTo,
      session: payload,
    });
  } catch {
    return NextResponse.json({ error: 'Unable to establish your account session.' }, { status: 503 });
  }
}

export async function DELETE() {
  await clearSupabaseSession();
  const store = await cookies();
  store.delete('needora_active_role');
  return NextResponse.json({ authenticated: false });
}
