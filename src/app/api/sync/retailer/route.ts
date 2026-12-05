import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { revalidateServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { authorizeUserAction, isAdminRole } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const session = await revalidateServerUnifiedSession();
  const auth = authorizeUserAction(session, {
    requiredRoles: ['retailer_partner'],
  });
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.reason }, { status: auth.status });
  }

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ dbConnected: false, categories: [], products: [], reels: [], branches: [], referrals: [], enquiries: [] });
  }

  const isAdmin = isAdminRole(session!.roles);
  const requestedRetailerId = req.nextUrl.searchParams.get('retailerId');

  const profQuery =
    isAdmin && requestedRetailerId
      ? supabase.from('retailer_profiles').select('*').eq('id', requestedRetailerId).maybeSingle()
      : supabase.from('retailer_profiles').select('*').eq('customer_id', session!.userId).maybeSingle();
  const profRes = await profQuery;
  const retailerId = profRes.data?.id || null;

  const [catRes, prodRes, reelRes, branchRes, referralRes, enqRes] = await Promise.all([
    supabase.from('categories').select('*').eq('is_active', true).order('display_order', { ascending: true }),
    retailerId
      ? supabase.from('products').select('*').eq('retailer_id', retailerId).order('created_at', { ascending: false })
      : Promise.resolve({ data: [] }),
    retailerId
      ? supabase.from('product_reels').select('*').eq('retailer_id', retailerId).order('created_at', { ascending: false })
      : Promise.resolve({ data: [] }),
    retailerId
      ? supabase.from('retailer_branches').select('*').eq('retailer_id', retailerId)
      : Promise.resolve({ data: [] }),
    retailerId
      ? supabase.from('service_referrals').select('*').eq('retailer_id', retailerId).order('created_at', { ascending: false })
      : Promise.resolve({ data: [] }),
    retailerId
      ? supabase.from('product_enquiries').select('*').eq('retailer_id', retailerId).order('created_at', { ascending: false })
      : Promise.resolve({ data: [] }),
  ]);

  return NextResponse.json({
    dbConnected: true,
    profile: profRes.data || null,
    categories: catRes.data || [],
    products: prodRes.data || [],
    reels: reelRes.data || [],
    branches: branchRes.data || [],
    referrals: referralRes.data || [],
    enquiries: enqRes.data || [],
  });
}

export async function POST(req: NextRequest) {
  const session = await revalidateServerUnifiedSession();
  const auth = authorizeUserAction(session, {
    requiredRoles: ['retailer_partner'],
    requireActivePartnerStatus: 'retailer',
  });
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.reason }, { status: auth.status });
  }

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Database unavailable. Configure Supabase env vars.' }, { status: 503 });
  }

  let body: { action?: string; payload?: Record<string, unknown> } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const { action, payload = {} } = body;
  const isAdmin = isAdminRole(session!.roles);
  const { data: ownProfile } = await supabase
    .from('retailer_profiles')
    .select('id')
    .eq('customer_id', session!.userId)
    .maybeSingle();
  const targetRetailerId = isAdmin && payload.retailer_id ? String(payload.retailer_id) : ownProfile?.id;
  if (!targetRetailerId) {
    return NextResponse.json({ error: 'No verified retailer profile linked to this account.' }, { status: 403 });
  }

  try {
    switch (action) {
      case 'create_product': {
        const price = Number(payload.base_price);
        const mrp = payload.mrp !== undefined ? Number(payload.mrp) : price;
        if (price > mrp) {
          return NextResponse.json({ error: 'Selling price cannot be greater than MRP.' }, { status: 400 });
        }
        const { data, error } = await supabase
          .from('products')
          .insert({
            retailer_id: targetRetailerId,
            product_name: String(payload.product_name || '').trim(),
            brand: String(payload.brand || 'Generic').trim(),
            category: String(payload.category || 'Electronics').trim(),
            description: String(payload.description || '').trim(),
            base_price: price,
            mrp,
            is_available: true,
            in_stock: true,
            is_active: true,
            // Enforces admin approval before public storefront display
            moderation_status: 'pending',
          })
          .select()
          .single();
        if (error) return NextResponse.json({ error: error.message }, { status: 400 });
        return NextResponse.json({ ok: true, product: data });
      }

      case 'update_product': {
        const id = String(payload.id || '');
        const patch: Record<string, unknown> = {};
        if (payload.base_price !== undefined) patch.base_price = Number(payload.base_price);
        if (payload.is_available !== undefined) {
          patch.is_available = Boolean(payload.is_available);
          patch.in_stock = Boolean(payload.is_available);
        }
        const { data, error } = await supabase
          .from('products')
          .update(patch)
          .eq('id', id)
          .eq('retailer_id', targetRetailerId)
          .select()
          .single();
        if (error) return NextResponse.json({ error: error.message }, { status: 400 });
        return NextResponse.json({ ok: true, product: data });
      }

      case 'toggle_branch': {
        const branchId = String(payload.id || '');
        const { data, error } = await supabase
          .from('retailer_branches')
          .update({ is_active: Boolean(payload.is_active) })
          .eq('id', branchId)
          .eq('retailer_id', targetRetailerId)
          .select()
          .single();
        if (error) return NextResponse.json({ error: error.message }, { status: 400 });
        return NextResponse.json({ ok: true, branch: data });
      }

      case 'upload_reel': {
        const { data, error } = await supabase
          .from('product_reels')
          .insert({
            retailer_id: targetRetailerId,
            product_id: payload.product_id || null,
            caption: String(payload.caption || '').trim(),
            video_storage_path: String(payload.video_storage_path || ''),
            thumbnail_storage_path: String(payload.thumbnail_storage_path || ''),
            video_duration_seconds: Number(payload.video_duration_seconds || 10),
            is_active: true,
            // Admin moderation required before customer reels feed displays it
            moderation_status: 'pending',
          })
          .select()
          .single();
        if (error) return NextResponse.json({ error: error.message }, { status: 400 });
        return NextResponse.json({ ok: true, reel: data });
      }

      case 'update_location': {
        const latitude = Number(payload.latitude);
        const longitude = Number(payload.longitude);
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
          return NextResponse.json({ error: 'Valid latitude and longitude coordinates are required.' }, { status: 400 });
        }
        const address_line = String(payload.address_line || '').trim();
        const city = String(payload.city || '').trim();
        if (!address_line || !city) {
          return NextResponse.json({ error: 'Shop address and city are required.' }, { status: 400 });
        }
        const patch: Record<string, unknown> = {
          address_line,
          locality: String(payload.locality || city).trim(),
          city,
          state: String(payload.state || 'Andhra Pradesh').trim(),
          country: String(payload.country || 'India').trim(),
          pincode: String(payload.pincode || '520010').trim(),
          latitude,
          longitude,
          location: `SRID=4326;POINT(${longitude} ${latitude})`,
        };
        const { data, error } = await supabase
          .from('retailer_profiles')
          .update(patch)
          .eq('id', targetRetailerId)
          .select()
          .single();
        if (error) return NextResponse.json({ error: error.message }, { status: 400 });
        return NextResponse.json({ ok: true, profile: data });
      }

      default:
        return NextResponse.json({ error: 'Unsupported retailer sync action.' }, { status: 400 });
    }
  } catch (err) {
    console.error('POST /api/sync/retailer error:', err);
    return NextResponse.json({ error: 'Retailer sync mutation failed.' }, { status: 500 });
  }
}
