import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { forgetProfile } from '@/lib/supabase/session';
import { tellReviewers } from '@/lib/supabase/partnerReview';
import { PROFILE_TABLE, TURNED_OFF, offerOf, type OfferKind, type Offers } from '@/lib/businessOffers';

export const dynamic = 'force-dynamic';

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
type Database = NonNullable<ReturnType<typeof getSupabaseServiceClient>>;

async function halves(database: Database, userId: string) {
  const [shop, service] = await Promise.all([
    database.from('retailer_profiles').select('*').eq('customer_id', userId).maybeSingle(),
    database.from('service_provider_profiles').select('*').eq('customer_id', userId).maybeSingle(),
  ]);
  if (shop.error || service.error) throw shop.error || service.error;
  return { products: shop.data, services: service.data } as Record<OfferKind, Record<string, any> | null>;
}
const describe = (rows: Record<OfferKind, Record<string, any> | null>): Offers => ({ products: offerOf('products', rows.products), services: offerOf('services', rows.services) });

export async function GET() {
  const database = getSupabaseServiceClient();
  if (!database) return fail('Needora is not available right now. Please try again.', 503);
  const session = await getServerUnifiedSession();
  if (!session) return fail('Sign in required.', 401);
  try {
    return NextResponse.json({ offers: describe(await halves(database, session.userId)) });
  } catch {
    return fail('We couldn’t load your business. Please try again.', 503);
  }
}

const bodySchema = z.object({ kind: z.enum(['products', 'services']), on: z.boolean(), category: z.string().trim().min(2).max(100).optional() });

/** Turns one half of the business on or off. A half that never existed is copied from the other and checked by an admin. */
export async function POST(request: Request) {
  const database = getSupabaseServiceClient();
  if (!database) return fail('Needora is not available right now. Please try again.', 503);
  const session = await getServerUnifiedSession();
  if (!session) return fail('Sign in required.', 401);
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail('Choose what you offer.', 400);
  const { kind, on, category } = parsed.data;
  try {
    const rows = await halves(database, session.userId);
    const mine = offerOf(kind, rows[kind]);
    const noteColumn = kind === 'products' ? 'kyc_rejection_reason' : 'review_notes';

    if (rows[kind]) {
      if (mine.state === (on ? 'on' : 'off')) return NextResponse.json({ offers: describe(rows), message: 'Nothing to change.' });
      // Only the owner's own switch moves here. Waiting, rejected and suspended belong to the reviewers.
      if (mine.state !== (on ? 'off' : 'on')) return fail(mine.state === 'suspended' ? 'This part is suspended. Contact Needora support.' : 'Our team is still checking this part.', 409);
      const other = offerOf(kind === 'products' ? 'services' : 'products', rows[kind === 'products' ? 'services' : 'products']);
      if (!on && other.state !== 'on') return fail('Keep at least one part on, so customers can find you.', 409);
      const saved = await database.from(PROFILE_TABLE[kind]).update({ is_active: on, [noteColumn]: on ? null : TURNED_OFF })
        .eq('customer_id', session.userId).eq('is_active', !on).select('*').single();
      if (saved.error) throw saved.error;
      forgetProfile(session.userId);
      return NextResponse.json({ offers: describe({ ...rows, [kind]: saved.data }), message: on ? `Your ${kind} are back on Needora.` : `Your ${kind} are hidden from customers. Nothing was deleted.` });
    }

    if (!on) return fail('Nothing to turn off.', 400);
    if (!category) return fail(`Choose the main category of your ${kind}.`, 400);
    const from = rows[kind === 'products' ? 'services' : 'products'];
    if (!from) return fail('Register your business first.', 409);
    if (offerOf(kind === 'products' ? 'services' : 'products', from).state === 'suspended') return fail('Your business is suspended. Contact Needora support.', 409);

    const point = `SRID=4326;POINT(${from.longitude} ${from.latitude})`;
    const shared = {
      customer_id: session.userId, contact_email: from.contact_email, contact_phone: from.contact_phone, primary_category: category,
      locality: from.locality, city: from.city, state: from.state, pincode: from.pincode, latitude: from.latitude, longitude: from.longitude,
      description: from.description, kyc_document_path: from.kyc_document_path, is_active: true,
    };
    const record: Record<string, unknown> = kind === 'services'
      ? {
          ...shared, provider_name: from.business_name, skills: [category], workshop_address: from.address_line, workshop_location: point,
          service_localities: [from.locality || from.city], working_hours: '09:00 AM - 08:00 PM', profile_image_url: from.logo_url, approval_status: 'pending',
        }
      : {
          ...shared, business_name: from.provider_name, legal_name: session.name || from.provider_name, address_line: from.workshop_address, location: point,
          trade_license_number: '', logo_url: from.profile_image_url, kyc_status: 'pending',
        };
    const saved = await database.from(PROFILE_TABLE[kind]).insert(record).select('*').single();
    if (saved.error) {
      if (saved.error.code === '23505') return fail('Another business already uses this email address. Contact Needora support.', 409);
      throw saved.error;
    }
    forgetProfile(session.userId);
    await tellReviewers(database, kind === 'products' ? 'retailer' : 'service', String(from.business_name || from.provider_name), false);
    return NextResponse.json({ offers: describe({ ...rows, [kind]: saved.data }), message: 'Sent to our team. We’ll tell you when it’s approved.' }, { status: 201 });
  } catch (error) {
    console.error('Business offer change failed:', error);
    return fail('We couldn’t save that. Please try again.', 503);
  }
}
