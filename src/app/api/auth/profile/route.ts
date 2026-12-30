import { NextResponse } from 'next/server';
import { z } from 'zod';
import { forgetProfile } from '@/lib/supabase/session';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { isValidPersonName } from '@/lib/trValidation';

function normalizeMobileInput(raw: unknown): string | null | undefined {
  if (raw === undefined) return undefined;
  const cleaned = String(raw || '').replace(/[^\d+]/g, '').trim();
  if (!cleaned) return null;
  if (/^[0-9]{10}$/.test(cleaned)) return `+91${cleaned}`;
  return cleaned;
}

const profileSchema = z.object({
  mobile: z.preprocess(
    (v) => normalizeMobileInput(v),
    z.string().regex(/^\+[0-9]{10,15}$/, 'Enter a valid 10–15 digit mobile number with country code.').nullable().optional()
  ),
  avatarUrl: z.string().trim().regex(/^https:\/\/[^\s/$.?#].[^\s]*$/i, 'Use a valid HTTPS URL for avatar.').optional().or(z.literal('')),
  city: z.string().trim().max(150).optional(),
  locationLabel: z.string().trim().max(500).optional(),
  fullName: z.string().trim().min(2).max(100).refine(isValidPersonName, 'Use letters, spaces, apostrophes, or hyphens only for your name.').optional(),
  state: z.enum(['Andhra Pradesh']).optional(),
  preferredLanguage: z.enum(['en', 'te', 'hi']).optional(),
}).refine((value) => Object.values(value).some((item) => item !== undefined));

export async function GET() {
  const user = await getServerUnifiedSession();
  if (!user) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const database = getSupabaseServiceClient();
  if (!database) return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  const { data, error } = await database.from('customers').select('*').eq('id', user.userId).maybeSingle();
  if (error) return NextResponse.json({ error: 'Unable to load profile.' }, { status: 503 });
  return NextResponse.json({ profile: data });
}

export async function PUT(request: Request) {
  const user = await getServerUnifiedSession();
  if (!user) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const parsed = profileSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message || 'Provide valid profile details.';
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }
  const database = getSupabaseServiceClient();
  if (!database) return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });

  const patch: Record<string, unknown> = {};
  if (parsed.data.fullName !== undefined) {
    patch.full_name = parsed.data.fullName;
    patch.is_profile_completed = true;
  }
  if (parsed.data.state !== undefined) patch.state = parsed.data.state;
  if (parsed.data.mobile !== undefined) {
    patch.mobile_number = parsed.data.mobile;
    patch.mobile_verified = Boolean(parsed.data.mobile);
  }
  if (parsed.data.avatarUrl !== undefined) patch.avatar_url = parsed.data.avatarUrl;
  if (parsed.data.city !== undefined) patch.city = parsed.data.city;
  if (parsed.data.locationLabel !== undefined) patch.location_label = parsed.data.locationLabel;
  if (parsed.data.preferredLanguage !== undefined) patch.preferred_language = parsed.data.preferredLanguage;

  const { data, error } = await database
    .from('customers')
    .update(patch)
    .eq('id', user.userId)
    .eq('is_active', true)
    .eq('is_deleted', false)
    .select('id, mobile_number, full_name, state, preferred_language, city, avatar_url')
    .single();

  if (error) {
    if (error.code === '23505') {
      return NextResponse.json(
        { error: 'This mobile number is already linked to another Needora account.' },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: error.message || 'Unable to save profile.' }, { status: 400 });
  }

  forgetProfile(user.userId);

  if (parsed.data.mobile !== undefined) {
    await database
      .from('user_roles')
      .update({ mobile_number: parsed.data.mobile })
      .eq('user_id', user.userId);
  }

  return NextResponse.json({ success: true, profile: data });
}
