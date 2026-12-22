import { NextResponse } from 'next/server';
import { getSupabaseIdentity, getSupabaseUserClient, saveSupabaseSession } from '@/lib/supabase/session';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { isAdminRole } from '@/lib/rbac';

export async function POST(request: Request) {
  const user = await getSupabaseIdentity();
  if (!user) return NextResponse.json({ error: 'Sign in before configuring MFA.' }, { status: 401 });
  const database = getSupabaseServiceClient();
  if (!database) return NextResponse.json({ error: 'Authentication is unavailable.' }, { status: 503 });
  const { data: admin, error: adminError } = await database
    .from('admin_users')
    .select('corporate_email')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .maybeSingle();
  if (adminError) return NextResponse.json({ error: 'Unable to verify admin access.' }, { status: 503 });
  if (!admin || (admin.corporate_email && admin.corporate_email.trim().toLowerCase() !== (user.email || '').trim().toLowerCase())) {
    return NextResponse.json({ error: 'Only active Admin accounts can configure MFA.' }, { status: 403 });
  }

  const client = await getSupabaseUserClient();
  if (!client) return NextResponse.json({ error: 'Sign in before configuring MFA.' }, { status: 401 });
  const identity = await client.auth.getUser();
  const profile = identity.data.user
    ? await database.from('customers').select('is_active,is_deleted').eq('id', identity.data.user.id).maybeSingle()
    : null;
  if (!profile?.data?.is_active || profile.data.is_deleted) {
    return NextResponse.json({ error: 'An active account is required.' }, { status: 403 });
  }
  const body = await request.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  const factors = await client.auth.mfa.listFactors();
  if (factors.error) return NextResponse.json({ error: 'Unable to load authentication factors.' }, { status: 503 });
  if (body.action === 'setup') {
    if (factors.data.totp.some(factor => factor.status === 'verified')) {
      return NextResponse.json({ error: 'An authenticator is already enrolled. Use the verification page.' }, { status: 409 });
    }
    for (const factor of factors.data.all.filter(factor => factor.factor_type === 'totp' && factor.status === 'unverified')) {
      const unenroll = await client.auth.mfa.unenroll({ factorId: factor.id });
      if (unenroll.error) return NextResponse.json({ error: 'Unable to restart authenticator enrollment.' }, { status: 503 });
    }
    const { data, error } = await client.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Needora authenticator' });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ factorId: data.id, secret: data.totp.secret, otpauthUri: data.totp.uri, qrCode: data.totp.qr_code, backupCodes: [] });
  }
  if (body.action !== 'verify' || !/^\d{6}$/.test(String(body.code || ''))) {
    return NextResponse.json({ error: 'Enter a six-digit authenticator code.' }, { status: 400 });
  }
  const factor = factors.data.all.find(factor =>
    factor.factor_type === 'totp' && (!body.factorId || factor.id === body.factorId));
  if (!factor) return NextResponse.json({ error: 'Enroll an authenticator first.' }, { status: 400 });
  const { data, error } = await client.auth.mfa.challengeAndVerify({ factorId: factor.id, code: String(body.code) });
  if (error) return NextResponse.json({ error: 'Invalid or expired authenticator code.' }, { status: 401 });
  await saveSupabaseSession(data);
  const session = await getServerUnifiedSession();
  const redirectTo = session && isAdminRole(session.roles) ? '/admin'
    : session?.retailerStatus === 'approved' ? '/retailer'
    : session?.serviceStatus === 'approved' ? '/service-partner' : '/customer/home';
  return NextResponse.json({ verified: true, aal: 'aal2', redirectTo });
}
