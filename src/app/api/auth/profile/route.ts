import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { getSupabaseServiceClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

function normalizeMobileInput(raw: string): string | null {
  const cleaned = raw.replace(/[\s()-]/g, '').trim();
  if (!cleaned) return null;
  if (/^\d{10}$/.test(cleaned)) {
    return `+91${cleaned}`;
  }
  return cleaned.startsWith('+') ? cleaned : `+${cleaned}`;
}

const ProfileUpdateSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(120).optional(),
  state: z.enum(['Telangana', 'Andhra Pradesh']).optional(),
  mobile: z
    .string()
    .optional()
    .nullable()
    .transform((v) => (v == null ? undefined : normalizeMobileInput(v)))
    .refine(
      (v) => v === undefined || v === null || /^\+[0-9]{10,15}$/.test(v),
      'Enter a valid mobile number with country code (e.g. +919876543210).'
    ),
  city: z.string().trim().max(120).optional(),
  locationLabel: z.string().trim().max(200).optional(),
  preferredLanguage: z.enum(['en', 'te', 'hi']).optional(),
});

export async function GET() {
  const session = getServerUnifiedSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const database = getSupabaseServiceClient();
  if (!database) {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  }

  const { data, error } = await database
    .from('customers')
    .select('id, email, mobile_number, full_name, state, preferred_language, city, location_label')
    .eq('id', session.userId)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message || 'Unable to load profile.' }, { status: 500 });
  }

  return NextResponse.json({
    profile: data || {
      id: session.userId,
      email: session.email,
      mobile_number: session.phone || null,
      full_name: session.name || '',
      state: 'Andhra Pradesh',
      preferred_language: 'en',
      city: null,
      location_label: null,
    },
  });
}

export async function PUT(request: Request) {
  const session = getServerUnifiedSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = ProfileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message || 'Provide valid profile details.';
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const database = getSupabaseServiceClient();
  if (!database) {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  }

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
  if (parsed.data.city !== undefined) patch.city = parsed.data.city;
  if (parsed.data.locationLabel !== undefined) patch.location_label = parsed.data.locationLabel;
  if (parsed.data.preferredLanguage !== undefined) {
    patch.preferred_language = parsed.data.preferredLanguage;
  }

  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: 'No fields supplied to update.' }, { status: 400 });
  }

  const { data, error } = await database
    .from('customers')
    .update(patch)
    .eq('id', session.userId)
    .eq('is_active', true)
    .eq('is_deleted', false)
    .select('id, email, mobile_number, full_name, state, preferred_language, city')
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

  if (parsed.data.mobile !== undefined) {
    await database
      .from('user_roles')
      .update({ mobile_number: parsed.data.mobile })
      .eq('user_id', session.userId);
  }

  return NextResponse.json({ success: true, profile: data });
}
