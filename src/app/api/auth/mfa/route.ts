import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { buildOtpAuthUri, generateBase32Secret, verifyTotpCode } from '@/lib/totp';
import { getSupabaseServiceClient } from '@/lib/supabase/server';

export async function POST(req: NextRequest) {
  let body: { action?: 'setup' | 'verify'; accountLabel?: string; secret?: string; code?: string; userId?: string } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request' }, { status: 400 });
  }

  if (body.action === 'setup') {
    const secret = generateBase32Secret(20);
    const label = (body.accountLabel || 'partner@needora.in').trim();
    const otpauthUri = buildOtpAuthUri(label, secret, 'Needora');
    const backupCodes = Array.from({ length: 6 }, () =>
      crypto.randomBytes(4).toString('hex').toUpperCase()
    );

    const supabase = getSupabaseServiceClient();
    if (supabase && body.userId) {
      await supabase.from('user_mfa_credentials').upsert(
        {
          user_id: body.userId,
          totp_secret_encrypted: secret,
          is_mfa_enabled: false,
          backup_codes_hash: backupCodes.map((c) => crypto.createHash('sha256').update(c).digest('hex')),
        },
        { onConflict: 'user_id' }
      );
    }

    return NextResponse.json({
      secret,
      otpauthUri,
      backupCodes,
    });
  }

  if (body.action === 'verify') {
    const cleanCode = (body.code || '').trim();
    if (!/^\d{6}$/.test(cleanCode)) {
      return NextResponse.json(
        { verified: false, error: 'Verification code must be exactly 6 digits.' },
        { status: 400 }
      );
    }

    let secret = (body.secret || '').trim();
    const supabase = getSupabaseServiceClient();
    if (!secret && supabase && body.userId) {
      const { data } = await supabase
        .from('user_mfa_credentials')
        .select('totp_secret_encrypted')
        .eq('user_id', body.userId)
        .maybeSingle();
      secret = data?.totp_secret_encrypted || '';
    }

    if (!secret) {
      return NextResponse.json(
        { verified: false, error: 'MFA secret not initialized. Please enroll Google Authenticator first.' },
        { status: 400 }
      );
    }

    const ok = verifyTotpCode(secret, cleanCode, 1);
    if (!ok) {
      return NextResponse.json(
        { verified: false, error: 'Invalid authenticator code. Please check your Google Authenticator app.' },
        { status: 401 }
      );
    }

    if (supabase && body.userId) {
      await supabase
        .from('user_mfa_credentials')
        .update({ is_mfa_enabled: true, last_verified_at: new Date().toISOString() })
        .eq('user_id', body.userId);
    }

    const res = NextResponse.json({ verified: true, aal: 'aal2' });
    res.cookies.set('needora_mfa_verified', 'aal2', {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 8,
    });
    return res;
  }

  return NextResponse.json({ error: 'Unsupported MFA action' }, { status: 400 });
}
