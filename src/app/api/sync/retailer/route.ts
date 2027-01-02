import { TOP_PRICE } from '@/lib/topPrice';
import { ownHalf } from '@/lib/supabase/ownBusiness';
import {z} from 'zod';
import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { isAdminRole } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const session = await getServerUnifiedSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required to view retailer records.' }, { status: 401 });
  }

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ dbConnected: false, categories: [], products: [], reels: [], branches: [], referrals: [], enquiries: [] });
  }

  const isAdmin = isAdminRole(session.roles || []);
  const requestedRetailerId = req.nextUrl.searchParams.get('retailerId');

  const profQuery =
    isAdmin && requestedRetailerId
      ? supabase.from('retailer_profiles').select('*').eq('id', requestedRetailerId).maybeSingle()
      : ownHalf(supabase, 'products', session.userId);
  const profRes = await profQuery;
  const retailerId = profRes.data?.id || null;

  const [catRes, prodRes, reelRes, branchRes, referralRes, enqRes] = await Promise.all([
    supabase.from('categories').select('*').eq('is_active', true).order('display_order', { ascending: true }),
    retailerId
      ? supabase.from('products').select('*').eq('retailer_id', retailerId).eq('is_active', true).order('created_at', { ascending: false })
      : Promise.resolve({ data: [], error: null }),
    retailerId
      ? supabase.from('product_reels').select('*').eq('retailer_id', retailerId).order('created_at', { ascending: false })
      : Promise.resolve({ data: [], error: null }),
    retailerId
      ? supabase.from('retailer_branches').select('*').eq('retailer_id', retailerId)
      : Promise.resolve({ data: [], error: null }),
    retailerId
      ? supabase.from('service_referrals').select('*').eq('retailer_id', retailerId).order('created_at', { ascending: false })
      : Promise.resolve({ data: [], error: null }),
    retailerId
      ? supabase.from('customer_enquiries').select('*,customer:customers(full_name,mobile_number)').eq('target_merchant_id', retailerId).order('created_at', { ascending: false })
      : Promise.resolve({ data: [], error: null }),
  ]);

  for (const result of [profRes, catRes, prodRes, reelRes, branchRes, referralRes, enqRes]) {
    if (result.error) return NextResponse.json({ error: 'Unable to load retailer records.' }, { status: 503 });
  }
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
  const session = await getServerUnifiedSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required to modify retailer records.' }, { status: 401 });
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
  const isAdmin = isAdminRole(session.roles || []);
  const { data: ownProfile } = await ownHalf(supabase, 'products', session.userId);
  const targetRetailerId = ownProfile?.id;
  if (!targetRetailerId) {
    return NextResponse.json({ error: 'No verified retailer profile linked to this account.' }, { status: 403 });
  }

  if (!ownProfile?.is_active || ownProfile.kyc_status !== 'approved') {
    return NextResponse.json({ error: 'Retailer approval is required before publishing.' }, { status: 403 });
  }
  try {
    if(['create_product','update_product'].includes(String(action))){
      const schema=z.object({id:z.string().uuid().optional(),product_name:z.string().trim().min(2).max(150).optional(),brand:z.string().max(100).optional(),category:z.string().trim().min(2).max(150).optional(),sub_category:z.string().trim().max(40).optional(),description:z.string().max(5000).optional(),base_price:z.number().finite().nonnegative().optional(),mrp:z.number().finite().nonnegative().optional(),stock_qty:z.number().nonnegative().max(10000000).nullable().optional(),image_paths:z.array(z.string().max(2000)).max(10).optional(),is_available:z.boolean().optional()});
      if(!schema.safeParse(payload).success)return NextResponse.json({error:'Check the listing name, category, prices, stock and images.'},{status:400});
    }
    switch (action) {
      case 'create_product': {
        const price = Number(payload.base_price);
        const mrp = payload.mrp !== undefined ? Number(payload.mrp) : price;
        if (!String(payload.product_name||'').trim()||!String(payload.category||'').trim()||!Number.isFinite(price)||!Number.isFinite(mrp)||price<0||mrp<0||price > mrp) {
          return NextResponse.json({ error: 'Selling price cannot be greater than MRP.' }, { status: 400 });
        }
        const { data, error } = await supabase
          .from('products')
          .insert({
            retailer_id: targetRetailerId,
            product_name: String(payload.product_name || '').trim(),
            brand: String(payload.brand || 'Generic').trim(),
            category: String(payload.category || 'Electronics').trim(),
            sub_category: String(payload.sub_category || '').trim() || null,
            description: String(payload.description || '').trim(),
            image_paths:Array.isArray(payload.image_paths)?payload.image_paths:[],
            base_price: price,
            stock_qty: payload.stock_qty == null ? null : Number(payload.stock_qty),
            mrp,
            is_available: payload.stock_qty !== 0,
            in_stock: payload.stock_qty !== 0,
            is_active: true,
            moderation_status: 'published',
          })
          .select()
          .single();
        if (error) return NextResponse.json({ error: error.message }, { status: 400 });
        return NextResponse.json({ ok: true, product: data });
      }

      // Many small items at once: a kirana shop's list from a photo, voice, a file or the ready list.
      case 'create_products': {
        const parsed = z.object({ items: z.array(z.object({
          name: z.string().trim().min(2).max(150), price: z.number().finite().positive().max(TOP_PRICE), category: z.string().trim().min(2).max(150), image: z.string().max(2000).optional(),
        })).min(1).max(200) }).safeParse(payload);
        if (!parsed.success) return NextResponse.json({ error: 'Every item needs a name and a price.' }, { status: 400 });
        const mine = await supabase.from('products').select('product_name').eq('retailer_id', targetRetailerId).eq('is_active', true);
        if (mine.error) return NextResponse.json({ error: 'Unable to check your products. Please try again.' }, { status: 503 });
        const plain = (name: string) => name.toLowerCase().replace(/\s+/g, ' ').trim();
        const taken = new Set((mine.data || []).map((row) => plain(row.product_name)));
        const fresh = parsed.data.items.filter((item) => !taken.has(plain(item.name)) && Boolean(taken.add(plain(item.name))));
        if (fresh.length) {
          const { error } = await supabase.from('products').insert(fresh.map((item) => ({
            retailer_id: targetRetailerId, product_name: item.name, brand: 'Generic', category: item.category, description: '', image_paths: item.image ? [item.image] : [],
            base_price: item.price, mrp: item.price, stock_qty: null, is_available: true, in_stock: true, is_active: true, moderation_status: 'published',
          })));
          if (error) return NextResponse.json({ error: 'Unable to save these items. Please try again.' }, { status: 400 });
        }
        return NextResponse.json({ ok: true, added: fresh.length, skipped: parsed.data.items.length - fresh.length });
      }

      case 'update_product': {
        const id = String(payload.id || '');
        const patch: Record<string, unknown> = {};
        if (payload.product_name !== undefined) patch.product_name = String(payload.product_name).trim();
        if (payload.description !== undefined) patch.description = String(payload.description);
        if(payload.category!==undefined)patch.category=payload.category;
        if(payload.sub_category!==undefined)patch.sub_category=String(payload.sub_category).trim()||null;
        if(payload.brand!==undefined)patch.brand=payload.brand;
        if(payload.mrp!==undefined)patch.mrp=payload.mrp;
        if(Array.isArray(payload.image_paths))patch.image_paths=payload.image_paths;
        if(['product_name','description','category','sub_category','brand','image_paths'].some(key=>payload[key]!==undefined))patch.moderation_status='published';
        if (payload.stock_qty !== undefined) {patch.stock_qty=payload.stock_qty===null?null:Number(payload.stock_qty);patch.in_stock=patch.is_available=payload.stock_qty===null||Number(payload.stock_qty)>0;}
        if (payload.base_price !== undefined) patch.base_price = Number(payload.base_price);
        if (payload.is_available !== undefined) {
          patch.is_available = Boolean(payload.is_available);
          patch.in_stock = Boolean(payload.is_available);
          // Back in stock without a count: a count left at 0 would still refuse every order.
          if (payload.is_available && payload.stock_qty === undefined) {
            const { data: current } = await supabase.from('products').select('stock_qty').eq('id', id).eq('retailer_id', targetRetailerId).maybeSingle();
            if (current?.stock_qty === 0) patch.stock_qty = null;
          }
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
            moderation_status: 'published',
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
          return NextResponse.json({ error: 'Valid latitude and longitude are required.' }, { status: 400 });
        }
        const address_line = String(payload.address_line || payload.address || '').trim();
        const city = String(payload.city || '').trim();
        if (!address_line || !city) {
          return NextResponse.json({ error: 'Shop address and city are required.' }, { status: 400 });
        }
        const rawState = String(payload.state || '');
        const state = rawState.includes('Telangana') ? 'Andhra Pradesh' : 'Andhra Pradesh';
        const rawPin = String(payload.pincode || payload.postalCode || '').replace(/\D/g, '');
        const pincode = /^[1-9][0-9]{5}$/.test(rawPin) ? rawPin : '520010';
        const { data, error } = await supabase
          .from('retailer_profiles')
          .update({
            address_line,
            locality: String(payload.locality || city).trim(),
            city,
            state,
            country: String(payload.country || 'India').trim(),
            pincode,
            latitude,
            longitude,
            location: `SRID=4326;POINT(${longitude} ${latitude})`,
          })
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
