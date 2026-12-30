import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { forgetProfile } from '@/lib/supabase/session';
import { tellReviewers } from '@/lib/supabase/partnerReview';
import { PROFILE_TABLE, TURNED_OFF, offerOf, type OfferKind, type BusinessSummary, type Offers } from '@/lib/businessOffers';
import { currentBusiness, type OwnBusiness } from '@/lib/supabase/ownBusiness';

export const dynamic = 'force-dynamic';

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
type Database = NonNullable<ReturnType<typeof getSupabaseServiceClient>>;

const NEW_ORDER = ['placed'];
/** The switcher's list: every business, and how much is waiting in it. */
async function summary(database: Database, all: OwnBusiness[]) {
  const ids = (kind: OfferKind) => all.map((business) => business[kind]?.id).filter(Boolean) as string[];
  const [orders, bookings, enquiries] = await Promise.all([
    database.from('orders').select('retailer_id').in('retailer_id', ids('products')).in('order_status', NEW_ORDER).limit(1000),
    database.from('service_appointments').select('provider_id').in('provider_id', ids('services')).eq('status', 'requested').limit(1000),
    database.from('customer_enquiries').select('target_merchant_id').in('target_merchant_id', [...ids('products'), ...ids('services')]).eq('status', 'open').limit(1000),
  ]);
  const waiting = [...(orders.data || []).map((row) => row.retailer_id), ...(bookings.data || []).map((row) => row.provider_id), ...(enquiries.data || []).map((row) => row.target_merchant_id)];
  return all.map((business): BusinessSummary => {
    const offers = describe(business);
    const states = [offers.products.state, offers.services.state];
    return {
      id: business.id, name: offers.products.name || offers.services.name || 'Your business', city: business.products?.city || business.services?.city || '',
      state: states.includes('on') ? 'open' : states.includes('waiting') ? 'waiting' : states.includes('rejected') ? 'rejected' : 'closed',
      waiting: waiting.filter((id) => id === business.products?.id || id === business.services?.id).length,
    };
  });
}
const describe = (rows: Pick<OwnBusiness, OfferKind>): Offers => ({ products: offerOf('products', rows.products), services: offerOf('services', rows.services) });

export async function GET() {
  const database = getSupabaseServiceClient();
  if (!database) return fail('Needora is not available right now. Please try again.', 503);
  const session = await getServerUnifiedSession();
  if (!session) return fail('Sign in required.', 401);
  try {
    const { all, current, error } = await currentBusiness(database, session.userId);
    if (error) throw error;
    return NextResponse.json({
      offers: describe(current || { products: null, services: null }), id: current?.id || '',
      businesses: all.length > 1 ? await summary(database, all) : all.map((business) => ({ id: business.id, name: business.products?.business_name || business.services?.provider_name })),
    });
  } catch {
    return fail('We couldn’t load your business. Please try again.', 503);
  }
}

const itemSchema = z.object({ name: z.string().trim().min(2).max(150), price: z.number().finite().min(1).max(1000000) });
const bodySchema = z.object({
  kind: z.enum(['products', 'services']), on: z.boolean(), category: z.string().trim().min(2).max(100).optional(),
  items: z.array(itemSchema).max(10).default([]),
});
const TOP_SERVICE_PRICE = 100000;

/** What the owner lists while turning a part on. Customers see it only once the part itself is approved. */
const addListings = (database: Database, kind: OfferKind, ownerId: string, category: string, items: z.infer<typeof itemSchema>[]) => (kind === 'products'
  ? database.from('products').insert(items.map((item) => ({
      retailer_id: ownerId, product_name: item.name, brand: 'Generic', category, description: '', image_paths: [],
      base_price: item.price, mrp: item.price, stock_qty: null, is_available: true, in_stock: true, is_active: true, moderation_status: 'published',
    })))
  : database.from('services').insert(items.map((item) => ({ provider_id: ownerId, service_name: item.name, category, price_inr: item.price, is_active: true, moderation_status: 'published' }))));

/** Turns one half of the business on or off. A half that never existed is copied from the other and checked by an admin. */
export async function POST(request: Request) {
  const database = getSupabaseServiceClient();
  if (!database) return fail('Needora is not available right now. Please try again.', 503);
  const session = await getServerUnifiedSession();
  if (!session) return fail('Sign in required.', 401);
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail(parsed.error.issues.some((issue) => issue.path[0] === 'items') ? 'Give each one a name and a price of ₹1 or more.' : 'Choose what you offer.', 400);
  const { kind, on, category, items } = parsed.data;
  if (kind === 'services' && items.some((item) => item.price > TOP_SERVICE_PRICE)) return fail('Enter a starting price between ₹1 and ₹1,00,000.', 400);
  // An empty part would show customers a page with nothing on it.
  const listFirst = () => NextResponse.json({ error: `Add at least one ${kind === 'products' ? 'product' : 'service'} first.`, listFirst: true }, { status: 409 });
  try {
    const { current: rows, error } = await currentBusiness(database, session.userId);
    if (error) throw error;
    if (!rows) return fail('Register your business first.', 409);
    const mine = offerOf(kind, rows[kind]);
    const noteColumn = kind === 'products' ? 'kyc_rejection_reason' : 'review_notes';

    if (rows[kind]) {
      if (mine.state === (on ? 'on' : 'off')) return NextResponse.json({ offers: describe(rows), message: 'Nothing to change.' });
      // Only the owner's own switch moves here. Waiting, rejected and suspended belong to the reviewers.
      if (mine.state !== (on ? 'off' : 'on')) return fail(mine.state === 'suspended' ? 'This part is suspended. Contact Needora support.' : 'Our team is still checking this part.', 409);
      const other = offerOf(kind === 'products' ? 'services' : 'products', rows[kind === 'products' ? 'services' : 'products']);
      if (!on && other.state !== 'on') return fail('Keep at least one part on, so customers can find you.', 409);
      if (on) {
        const listed = await database.from(kind).select('id').eq(kind === 'products' ? 'retailer_id' : 'provider_id', rows[kind].id).eq('is_active', true).limit(1);
        if (listed.error) throw listed.error;
        if (!listed.data.length) {
          if (!items.length) return listFirst();
          const added = await addListings(database, kind, rows[kind].id, category || rows[kind].primary_category, items);
          if (added.error) throw added.error;
        }
      }
      const saved = await database.from(PROFILE_TABLE[kind]).update({ is_active: on, [noteColumn]: on ? null : TURNED_OFF })
        .eq('id', rows[kind].id).eq('is_active', !on).select('*').single();
      if (saved.error) throw saved.error;
      forgetProfile(session.userId);
      return NextResponse.json({ offers: describe({ ...rows, [kind]: saved.data }), message: on ? `Your ${kind} are back on Needora.` : `Your ${kind} are hidden from customers. Nothing was deleted.` });
    }

    if (!on) return fail('Nothing to turn off.', 400);
    if (!category) return fail(`Choose the main category of your ${kind}.`, 400);
    if (!items.length) return listFirst();
    const from = rows[kind === 'products' ? 'services' : 'products'];
    if (!from) return fail('Register your business first.', 409);
    if (offerOf(kind === 'products' ? 'services' : 'products', from).state === 'suspended') return fail('Your business is suspended. Contact Needora support.', 409);

    const point = `SRID=4326;POINT(${from.longitude} ${from.latitude})`;
    const shared = {
      customer_id: session.userId, ...(from.business_id ? { business_id: from.business_id } : {}), contact_email: from.contact_email, contact_phone: from.contact_phone, primary_category: category,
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
      if (saved.error.code === '23505') return fail('This part of your business is already with our team.', 409);
      throw saved.error;
    }
    const added = await addListings(database, kind, saved.data.id, category, items);
    if (added.error) {
      // Nothing half done: the part made a moment ago goes too, so trying again starts clean.
      await database.from(PROFILE_TABLE[kind]).delete().eq('id', saved.data.id);
      throw added.error;
    }
    forgetProfile(session.userId);
    await tellReviewers(database, kind === 'products' ? 'retailer' : 'service', String(from.business_name || from.provider_name), false);
    return NextResponse.json({ offers: describe({ ...rows, [kind]: saved.data }), message: 'Sent to our team. We’ll tell you when it’s approved.' }, { status: 201 });
  } catch (error) {
    console.error('Business offer change failed:', error);
    return fail('We couldn’t save that. Please try again.', 503);
  }
}
