import { cleanSlug } from '@/lib/urls';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { getFullyAuthenticatedIdentity, clearSupabaseSession } from '@/lib/supabase/session';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { publicAssetUrl } from '@/lib/supabase/catalog';
import { accountTransaction } from '@/lib/supabase/transactions';

const tables: Record<string, string> = {
  addresses: 'customer_addresses', favourites: 'saved_list', saved: 'saved_list',
  transactions: 'customer_transactions', feedback: 'feedback', tickets: 'support_tickets',
};
/** A saved shop is a favourite business; everything else is a saved item. */
const BUSINESS_TYPES = ['retailer', 'provider'];
const ITEM_TYPES = ['product', 'service', 'reel', 'post'];
const addressSchema = z.object({
  id: z.string().uuid().optional(), label: z.enum(['Home', 'Work', 'Other']),
  addressLine: z.string().trim().min(4), locality: z.string().trim().min(2), city: z.string().trim().min(2),
  state: z.enum(['Andhra Pradesh']), pincode: z.string().regex(/^[1-9][0-9]{5}$/),
  latitude: z.number().min(12.6).max(19.95).nullable().default(null), longitude: z.number().min(76.7).max(84.85).nullable().default(null),
  isDefault: z.boolean().default(false),
});

export async function GET(request: Request) {
  const session = await getServerUnifiedSession();
  if (!session) return NextResponse.json({ error: 'Sign in to view account records.' }, { status: 401 });
  const resource = new URL(request.url).searchParams.get('resource') || '';
  const table = tables[resource];
  if (resource === 'business') {
    const database = getSupabaseServiceClient();
    if (!database) return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
    const results = await Promise.all([database.from('retailer_profiles').select('id,slug,city,business_name,is_active').eq('customer_id', session.userId), database.from('service_provider_profiles').select('id,slug,city,provider_name,is_active').eq('customer_id', session.userId)]);
    if (results.some(result => result.error)) return NextResponse.json({ error: 'Unable to load business profiles.' }, { status: 503 });
    return NextResponse.json({ records: results.flatMap<Record<string, any>>(result => result.data || []).map(row => ({ id: row.id, name: row.business_name || row.provider_name, slug: row.slug, city: row.city, active: row.is_active })) });
  }
  if (!table) return NextResponse.json({ error: 'Unknown account resource.' }, { status: 400 });
  const database = getSupabaseServiceClient();
  if (!database) return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  const listing = resource === 'favourites' || resource === 'saved';
  let query = database.from(table).select('*').eq('customer_id', session.userId);
  if (listing) query = query.in('entity_type', resource === 'favourites' ? BUSINESS_TYPES : ITEM_TYPES);
  const { data, error } = await query.order('created_at', { ascending: false }).limit(100);
  if (error) return NextResponse.json({ error: 'Unable to load account records.' }, { status: 503 });
  if (listing) {
    const ids = data.map(row => row.entity_id);
    const targetTables = resource === 'favourites'
      ? ['retailer_profiles', 'service_provider_profiles']
      : ['products', 'services', 'product_reels', 'community_posts'];
    const targets = ids.length ? await Promise.all(targetTables.map(table => database.from(table).select('*').in('id', ids))) : [];
    if (targets.some(result => result.error)) return NextResponse.json({ error: 'Unable to load saved content details.' }, { status: 503 });
    const found = new Map(targets.flatMap<Record<string, any>>(result => result.data || []).map(item => [item.id, item]));
    return NextResponse.json({ records: data.map(row => {
      const id = row.entity_id, kind = row.entity_type;
      const target = found.get(id);
      const name = target?.business_name || target?.provider_name || target?.product_name || target?.service_name || (target?.caption || target?.content)?.split('\n')[0] || 'No longer listed';
      return { ...row,
        name, title: name,
        subtitle: [target?.primary_category || target?.category, target?.city].filter(Boolean).join(', '),
        price: kind === 'product' ? target?.base_price : kind === 'service' ? target?.price_inr : null,
        image: kind === 'provider' ? publicAssetUrl('user-avatars', target?.profile_image_url)
          : kind === 'retailer' ? target?.logo_url || target?.cover_image_url
          : publicAssetUrl('product-images', kind === 'reel' ? target?.thumbnail_storage_path : target?.image_paths?.[0]),
        city: target?.city || '', phone: target?.contact_phone || '',
        href: kind === 'retailer' || kind === 'provider' ? '/shops/' + cleanSlug(target?.slug || id) : kind === 'post' ? '/explore' : kind === 'reel' ? '/reels/' + id.slice(0, 8) : (kind === 'product' ? '/products/' : '/services/') + cleanSlug(target?.slug || id),
      };
    }) });
  }
  return NextResponse.json({ records: data });
}

export async function POST(request: Request) {
  const session = await getServerUnifiedSession();
  if (!session) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const resource = new URL(request.url).searchParams.get('resource');
  const body = await request.json().catch(() => null);
  const database = getSupabaseServiceClient();
  if (!database) return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  if (resource === 'addresses') {
    const parsed = addressSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Complete street address, locality, city, state, and a valid 6-digit pincode.' },
        { status: 400 }
      );
    }
    const address = parsed.data;
    try {
      const geoWkt =
        address.latitude != null && address.longitude != null
          ? `SRID=4326;POINT(${address.longitude} ${address.latitude})`
          : null;

      if (address.isDefault) {
        await database
          .from('customer_addresses')
          .update({ is_default: false })
          .eq('customer_id', session.userId);
      }

      const payload: Record<string, unknown> = {
        customer_id: session.userId,
        label: address.label,
        address_line: address.addressLine,
        locality: address.locality,
        city: address.city,
        state: address.state,
        pincode: address.pincode,
        latitude: address.latitude,
        longitude: address.longitude,
        coordinates: geoWkt,
        is_default: address.isDefault,
        updated_at: new Date().toISOString(),
      };

      let saved;
      if (address.id) {
        const upd = await database
          .from('customer_addresses')
          .update(payload)
          .eq('id', address.id)
          .eq('customer_id', session.userId)
          .select('id,label,address_line,locality,city,state,pincode,latitude,longitude,is_default')
          .single();
        if (upd.error) throw upd.error;
        saved = upd.data;
      } else {
        const ins = await database
          .from('customer_addresses')
          .insert(payload)
          .select('id,label,address_line,locality,city,state,pincode,latitude,longitude,is_default')
          .single();
        if (ins.error) throw ins.error;
        saved = ins.data;
      }
      return NextResponse.json({ success: true, records: [saved] }, { status: 201 });
    } catch (error) {
      console.error('Address save error:', error);
      return NextResponse.json({ error: 'Unable to save this address.' }, { status: 400 });
    }
  }
  if (resource === 'feedback') {
    const parsed = z.object({ rating: z.number().int().min(1).max(5), feedbackType: z.enum(['general', 'bug_report', 'merchant_review', 'feature_request']), text: z.string().trim().min(3).max(5000) }).safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: 'Provide a rating, feedback type and message.' }, { status: 400 });
    const { data, error } = await database.from('feedback').insert({ customer_id: session.userId, rating: parsed.data.rating, feedback_type: parsed.data.feedbackType, feedback_text: parsed.data.text }).select().single();
    if (error) return NextResponse.json({ error: 'Unable to save feedback.' }, { status: 400 });
    return NextResponse.json({ success: true, record: data }, { status: 201 });
  }
  if (resource === 'tickets') {
    const parsed = z
      .object({
        subject: z.string().trim().min(2, 'Enter a ticket subject (at least 2 characters).').max(200),
        description: z.string().trim().min(3, 'Enter support details (at least 3 characters).').max(5000),
      })
      .safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Provide a subject and support request.' },
        { status: 400 }
      );
    }
    const { data, error } = await database.from('support_tickets').insert({ customer_id: session.userId, ...parsed.data }).select().single();
    if (error) return NextResponse.json({ error: 'Unable to save the support request.' }, { status: 400 });
    return NextResponse.json({ success: true, record: data }, { status: 201 });
  }
  if (resource === 'business') {
    const parsed = z.object({ active: z.boolean() }).safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: 'Choose a business status.' }, { status: 400 });
    try {
      const count = await accountTransaction(session.userId, async transaction => {
        const retailerCount = await transaction.$executeRaw`UPDATE public.retailer_profiles SET is_active=${parsed.data.active} WHERE customer_id=${session.userId}::uuid AND kyc_status IN ('approved','pending')`;
        const providerCount = await transaction.$executeRaw`UPDATE public.service_provider_profiles SET is_active=${parsed.data.active} WHERE customer_id=${session.userId}::uuid AND approval_status IN ('active','pending')`;
        return retailerCount + providerCount;
      });
      if (!count) return NextResponse.json({ error: 'No eligible business profile is linked to your account.' }, { status: 404 });
    } catch {
      return NextResponse.json({ error: 'Unable to update business availability.' }, { status: 400 });
    }
    return NextResponse.json({ success: true });
  }
  return NextResponse.json({ error: 'Unsupported account operation.' }, { status: 400 });
}

export async function PATCH(request: Request) {
  const session = await getServerUnifiedSession();
  if (!session) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const resource = new URL(request.url).searchParams.get('resource');
  const parsed = z.object({ id: z.string().uuid() }).safeParse(await request.json().catch(() => null));
  if (resource !== 'addresses' || !parsed.success) return NextResponse.json({ error: 'Select an address.' }, { status: 400 });
  try {
    await accountTransaction(session.userId, async transaction => {
      const rows = await transaction.$queryRaw<Array<{ id: string }>>`SELECT id FROM public.customer_addresses WHERE id=${parsed.data.id}::uuid AND customer_id=${session.userId}::uuid`;
      if (!rows.length) throw new Error('Address not found.');
      await transaction.$executeRaw`UPDATE public.customer_addresses SET is_default=(id=${parsed.data.id}::uuid) WHERE customer_id=${session.userId}::uuid`;
    });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Unable to set the default address.' }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  const session = await getServerUnifiedSession();
  if (!session) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const resource = new URL(request.url).searchParams.get('resource') || '';
  const body = await request.json().catch(() => null);
  if (resource === 'profile') {
    const identity = await getFullyAuthenticatedIdentity();
    if (body?.confirmation !== 'DELETE' || !identity?.last_sign_in_at || Date.now() - Date.parse(identity.last_sign_in_at) > 10 * 60 * 1000) {
      return NextResponse.json({ error: 'Sign in again, then confirm deletion with DELETE.' }, { status: 403 });
    }
    try {
      await accountTransaction(session.userId, async transaction => {
        await transaction.$queryRaw`SELECT id FROM public.retailer_profiles WHERE customer_id=${session.userId}::uuid ORDER BY id FOR NO KEY UPDATE`;
        await transaction.$queryRaw`SELECT id FROM public.service_provider_profiles WHERE customer_id=${session.userId}::uuid ORDER BY id FOR NO KEY UPDATE`;
        const active = await transaction.$queryRaw<Array<{ id: string }>>`
          SELECT id FROM public.service_appointments WHERE (customer_id=${session.userId}::uuid
            OR provider_id IN (SELECT id FROM public.service_provider_profiles WHERE customer_id=${session.userId}::uuid))
            AND status NOT IN ('completed','cancelled')
          UNION ALL SELECT id FROM public.orders WHERE (customer_id=${session.userId}::uuid
            OR retailer_id IN (SELECT id FROM public.retailer_profiles WHERE customer_id=${session.userId}::uuid)) AND order_status NOT IN ('delivered','cancelled') LIMIT 1
        `;
        if (active.length) throw new Error('Complete or cancel active orders and appointments first.');
        await transaction.$executeRaw`UPDATE public.customers SET is_active=false,is_deleted=true,deleted_at=now(),full_name='Deleted customer',mobile_number=NULL,email=NULL,avatar_url=NULL WHERE id=${session.userId}::uuid`;
        await transaction.$executeRaw`UPDATE public.retailer_profiles SET is_active=false WHERE customer_id=${session.userId}::uuid`;
        await transaction.$executeRaw`UPDATE public.service_provider_profiles SET is_active=false WHERE customer_id=${session.userId}::uuid`;
        await transaction.$executeRaw`UPDATE public.admin_users SET is_active=false WHERE user_id=${session.userId}::uuid`;
        await transaction.$executeRaw`UPDATE public.community_posts SET is_active=false WHERE customer_id=${session.userId}::uuid`;
      });
      await clearSupabaseSession();
      return NextResponse.json({ success: true });
    } catch (error) {
      return NextResponse.json({ error: error instanceof Error && error.message === 'Complete or cancel active orders and appointments first.' ? error.message : 'Unable to deactivate the account.' }, { status: 400 });
    }
  }
  if (!['addresses', 'favourites', 'saved'].includes(resource) || !z.string().uuid().safeParse(body?.id).success) {
    return NextResponse.json({ error: 'Select a valid account record.' }, { status: 400 });
  }
  const database = getSupabaseServiceClient();
  if (!database) return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  const { error } = await database.from(tables[resource]).delete().eq('id', body.id).eq('customer_id', session.userId);
  if (error) return NextResponse.json({ error: 'Unable to remove the record.' }, { status: 400 });
  return NextResponse.json({ success: true });
}
