import { after, NextResponse } from 'next/server';
import { deliverPushes } from '@/lib/push';
import { z } from 'zod';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { requireOwnedVerification } from '@/lib/supabase/verification';
import { isValidPersonName } from '@/lib/trValidation';
import { sameBusiness } from '@/lib/businessOffers';
import { MOST_BUSINESSES, chooseBusiness, currentBusiness, emailTaken } from '@/lib/supabase/ownBusiness';
import { forgetProfile } from '@/lib/supabase/session';
import { tellReviewers } from '@/lib/supabase/partnerReview';

export const dynamic = 'force-dynamic';

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const INDIAN_MOBILE_REGEX = /^\+91[6-9][0-9]{9}$/;
const E164_MOBILE_REGEX = /^\+[1-9][0-9]{7,14}$/;

function normalizePartnerPhone(raw: string): string {
  const cleaned = raw.trim().replace(/[\s\-()]/g, '');
  if (/^[6-9][0-9]{9}$/.test(cleaned)) return `+91${cleaned}`;
  if (/^91[6-9][0-9]{9}$/.test(cleaned)) return `+${cleaned}`;
  if (/^0[6-9][0-9]{9}$/.test(cleaned)) return `+91${cleaned.slice(1)}`;
  return cleaned;
}

function isValidPartnerPhone(raw: string): boolean {
  const normalized = normalizePartnerPhone(raw);
  const digits = normalized.replace(/\D/g, '');
  // Reject repeated single digits (e.g. 9999999999, 0000000000) or sequential dummy numbers
  if (digits.length < 10 || /^(\d)\1+$/.test(digits.slice(-10))) return false;
  if (normalized.startsWith('+91')) return INDIAN_MOBILE_REGEX.test(normalized);
  return E164_MOBILE_REGEX.test(normalized);
}

const partnerPhoneSchema = z
  .string()
  .trim()
  .refine(
    isValidPartnerPhone,
    'Enter a valid mobile number with country code (e.g. +919876543210 or 10-digit Indian number starting with 6–9).'
  )
  .transform(normalizePartnerPhone);

const retailerApplySchema = z.object({
  type: z.literal('retailer'),
  newBusiness: z.boolean().default(false),
  businessName: z.string().trim().min(2, 'Enter a valid business / shop name.'),
  ownerName: z.string().trim().min(2, 'Enter the owner full name.').max(100).refine(isValidPersonName, 'Use letters, spaces, apostrophes, or hyphens only for the owner name.'),
  phone: partnerPhoneSchema,
  email: z.string().trim().email('Enter a valid email address.'),
  categoryName: z.string().trim().min(2, 'Select a business category.'),
  description: z.string().trim().min(5, 'Enter at least 5 characters for business description.'),
  address: z.string().trim().min(4, 'Enter the shop street address.'),
  locality: z.string().trim().optional().default(''),
  city: z.string().trim().min(2, 'Enter the shop city.'),
  state: z.enum(['Andhra Pradesh']).default('Andhra Pradesh'),
  pincode: z.string().trim().regex(/^[1-9][0-9]{5}$/, 'Enter a valid 6-digit Indian pincode (e.g. 520001).'),
  latitude: z.number().nullable().optional(),
  longitude: z.number().nullable().optional(),
  imageUrl: z.string().trim().optional().default(''),
  kycDocType: z.string().trim().min(2, 'Select a KYC document type.'),
  kycDocUrl: z.string().trim().min(2, 'Upload a KYC verification document before submitting.'),
  gstin: z
    .string()
    .trim()
    .optional()
    .default('')
    .transform((v) => v.toUpperCase())
    .refine((v) => !v || GSTIN_REGEX.test(v), 'Enter a valid 15-character GSTIN or leave it blank.'),
});

const serviceApplySchema = z.object({
  type: z.literal('service'),
  newBusiness: z.boolean().default(false),
  pincode: z.string().trim().regex(/^[1-9][0-9]{5}$/, 'Enter a valid 6-digit Indian pincode (e.g. 520001).'),
  providerName: z.string().trim().min(2, 'Enter a valid practice / technician name.'),
  contactPerson: z.string().trim().min(2, 'Enter the contact person name.').max(100).refine(isValidPersonName, 'Use letters, spaces, apostrophes, or hyphens only for the contact person name.'),
  phone: partnerPhoneSchema,
  email: z.string().trim().email('Enter a valid email address.'),
  serviceCategories: z.array(z.string()).min(1, 'Select at least one service category.'),
  skills: z.array(z.string()).min(1, 'Enter at least one skill.'),
  description: z.string().trim().min(5, 'Enter at least 5 characters describing your services.'),
  serviceLocations: z.array(z.string()).min(1, 'Enter service localities.'),
  city: z.string().trim().min(2, 'Enter your base city.'),
  state: z.enum(['Andhra Pradesh']).default('Andhra Pradesh'),
  kycDocUrl: z.string().trim().min(2, 'Upload a KYC verification document before submitting.').max(500),
  workingHours: z.string().trim().min(2, 'Enter your working hours.'),
  latitude: z.number().nullable().optional(),
  longitude: z.number().nullable().optional(),
  profileImage: z.string().trim().optional().default(''),
  serviceImage: z.string().trim().optional().default(''),
});

const applySchema = z.discriminatedUnion('type', [retailerApplySchema, serviceApplySchema]);

export async function POST(request: Request) {
  after(deliverPushes);
  const session = await getServerUnifiedSession();
  if (!session) {
    return NextResponse.json({ error: 'Sign in before applying.' }, { status: 401 });
  }

  const parsed = applySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const firstMsg = parsed.error.issues[0]?.message || 'Complete the required application fields.';
    return NextResponse.json({ error: firstMsg, issues: parsed.error.issues }, { status: 400 });
  }

  const body = parsed.data;
  const CITY_COORDS: Record<string, { lat: number; lng: number }> = {
    nidamanuru: { lat: 16.4326, lng: 80.6542 },
    nidamarru: { lat: 16.4326, lng: 80.6542 },
    ramavarapadu: { lat: 16.5269, lng: 80.6822 },
    ramavarappadu: { lat: 16.5269, lng: 80.6822 },
    vijayawada: { lat: 16.5062, lng: 80.648 },
    guntur: { lat: 16.3067, lng: 80.4365 },
  };
  const fallbackCity = CITY_COORDS[body.city.trim().toLowerCase()] || CITY_COORDS.nidamanuru;
  const rawLat = body.latitude;
  const rawLng = body.longitude;
  const inBounds =
    rawLat != null &&
    rawLng != null &&
    rawLat >= 12.6 &&
    rawLat <= 19.95 &&
    rawLng >= 76.7 &&
    rawLng <= 84.85;
  const latitude = inBounds ? rawLat! : fallbackCity.lat;
  const longitude = inBounds ? rawLng! : fallbackCity.lng;

  const database = getSupabaseServiceClient();
  if (!database) {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  }

  try {
    await requireOwnedVerification(session.userId, body.kycDocUrl);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Verification document unavailable.' },
      { status: 400 }
    );
  }

  // Ensure the customer parent record exists before inserting partner profile (prevents FK 23503 on fresh OAuth accounts)
  const customerCheck = await database
    .from('customers')
    .select('id')
    .eq('id', session.userId)
    .maybeSingle();

  if (!customerCheck.data) {
    const fallbackName =
      body.type === 'retailer' ? body.ownerName : body.contactPerson;
    await database.from('customers').insert({
      id: session.userId,
      email: session.email || body.email,
      full_name: fallbackName || session.name || 'Needora Customer',
      state: body.state,
      is_active: true,
      is_deleted: false,
    });
  }

  const location = `SRID=4326;POINT(${longitude} ${latitude})`;
  const record: Record<string, unknown> =
    body.type === 'retailer'
      ? {
          customer_id: session.userId,
          business_name: body.businessName,
          legal_name: body.ownerName,
          contact_email: body.email,
          contact_phone: body.phone,
          primary_category: body.categoryName,
          address_line: body.address,
          locality: body.locality || body.city,
          city: body.city,
          state: body.state,
          pincode: body.pincode,
          latitude,
          longitude,
          location,
          description: body.description,
          gstin: body.gstin || null,
          trade_license_number: body.kycDocType || '',
          kyc_document_path: body.kycDocUrl,
          logo_url: body.imageUrl || null,
          kyc_status: 'pending',
          is_active: true,
          kyc_rejection_reason: null,
        }
      : {
          customer_id: session.userId,
          provider_name: body.providerName,
          contact_email: body.email,
          contact_phone: body.phone,
          primary_category: body.serviceCategories[0],
          skills: body.skills,
          workshop_address: body.serviceLocations.join(', '),
          locality: body.serviceLocations[0] || body.city,
          city: body.city,
          state: body.state,
          pincode: body.pincode,
          kyc_document_path: body.kycDocUrl,
          latitude,
          longitude,
          workshop_location: location,
          description: body.description,
          service_localities: body.serviceLocations,
          working_hours: body.workingHours,
          profile_image_url: body.profileImage || null,
          approval_status: 'pending',
          is_active: true,
          review_notes: null,
        };

  const table = body.type === 'retailer' ? 'retailer_profiles' : 'service_provider_profiles';

  // Prevent duplicate partner registrations using the same normalized mobile number
  const last10 = body.phone.replace(/\D/g, '').slice(-10);
  const dupPhoneCheck = await database
    .from(table)
    .select('id, customer_id, contact_phone')
    .neq('customer_id', session.userId)
    .ilike('contact_phone', `%${last10}`)
    .limit(1);

  if (dupPhoneCheck.data && dupPhoneCheck.data.length > 0) {
    return NextResponse.json(
      {
        error: `This mobile number (${body.phone}) is already registered with another ${
          body.type === 'retailer' ? 'Retailer Partner' : 'Service Partner'
        } account. Please use a different mobile number.`,
        issues: [{ path: ['phone'], message: 'Already used by another partner account.' }],
      },
      { status: 409 }
    );
  }

  if (await emailTaken(database, session.userId, body.email)) {
    return NextResponse.json({ error: 'Another partner application already uses this email address. Enter a different one.', issues: [{ path: ['email'], message: 'Already used by another application.' }] }, { status: 409 });
  }

  const owned = await currentBusiness(database, session.userId);
  if (owned.error) return NextResponse.json({ error: 'We couldn’t check your businesses. Please try again.' }, { status: 503 });
  const kind = body.type === 'retailer' ? ('products' as const) : ('services' as const);
  const another = body.newBusiness && owned.all.length > 0;
  if (another) {
    // The database learns about several businesses in 20261230060000_several_businesses.sql.
    if (owned.all.some((business) => business.id === 'only')) return NextResponse.json({ error: 'Adding another business isn’t switched on yet. Please try again later.' }, { status: 503 });
    if (owned.all.length >= MOST_BUSINESSES) return NextResponse.json({ error: `One account can have ${MOST_BUSINESSES} businesses. Contact Needora support to add more.` }, { status: 409 });
    const nameKey = kind === 'products' ? 'business_name' : 'provider_name';
    const name = body.type === 'retailer' ? body.businessName : body.providerName;
    if (owned.all.some((business) => sameBusiness(business[kind]?.[nameKey], name) && business[kind]?.city === body.city)) {
      return NextResponse.json({ error: `You already have ${name} in ${body.city}. Open it from the list in your dashboard.` }, { status: 409 });
    }
  } else if (owned.current && owned.current.id !== 'only') {
    // A shop joins the service it was registered beside, and the other way round.
    record.business_id = owned.current.id;
  }

  // Allow re-submitting a rejected / requires_reupload application instead of adding it twice
  const existing = { data: another ? null : owned.current?.[kind] || null };

  let savedId: string | null = null;
  let dbError: { code?: string; message?: string; details?: string } | null = null;

  if (existing.data) {
    const existingStatus =
      body.type === 'retailer'
        ? (existing.data as { kyc_status?: string }).kyc_status
        : (existing.data as { approval_status?: string }).approval_status;

    // Service partners who were turned down are stored as 'under_review'.
    if (['pending', 'rejected', 'requires_reupload', 'under_review'].includes(existingStatus || '')) {
      const { customer_id: _omitCustomer, business_id: _omitBusiness, ...updatePatch } = record;
      const upd = await database
        .from(table)
        .update(updatePatch)
        .eq('id', existing.data.id)
        .select('id')
        .single();
      savedId = upd.data?.id || null;
      dbError = upd.error;
    } else {
      const approved = existingStatus === 'approved' || existingStatus === 'active';
      return NextResponse.json(
        {
          error: approved
            ? 'You’re already approved. Open your dashboard to change your details.'
            : 'This partner account is suspended. Contact Needora support to reopen it.',
        },
        { status: 409 }
      );
    }
  } else {
    const ins = await database.from(table).insert(record).select('*').single();
    savedId = ins.data?.id || null;
    if (ins.data?.business_id) await chooseBusiness(ins.data.business_id);
    dbError = ins.error;
  }

  if (dbError || !savedId) {
    console.error('Partner application save error:', dbError);
    if (dbError?.code === '23505') {
      const emailTaken = /contact_email/.test(`${dbError.message} ${dbError.details}`);
      return NextResponse.json(
        {
          error: emailTaken
            ? 'Another partner application already uses this email address. Enter a different one.'
            : 'A partner application already exists for this account.',
          ...(emailTaken ? { issues: [{ path: ['email'], message: 'Already used by another application.' }] } : {}),
        },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: 'Unable to save the application. Please try again.' }, { status: 503 });
  }

  await database
    .from('user_roles')
    .upsert(
      { user_id: session.userId, role: body.type === 'retailer' ? 'retailer_partner' : 'service_provider' },
      { onConflict: 'user_id,role' }
    );

  forgetProfile(session.userId);
  await tellReviewers(
    database,
    body.type,
    body.type === 'retailer' ? body.businessName : body.providerName,
    Boolean(existing.data)
  );

  return NextResponse.json(
    {
      success: true,
      businessId: savedId,
      status: 'pending',
      message: 'Application and KYC document saved. Admin approval is required before publishing.',
    },
    { status: 201 }
  );
}
