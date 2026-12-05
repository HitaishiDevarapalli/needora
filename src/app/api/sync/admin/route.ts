import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { revalidateServerAdminSession } from '@/lib/admin/session';
import { canAccessModule, canPerformAdminAction } from '@/lib/admin/rbac';

export const dynamic = 'force-dynamic';

export async function GET() {
  const adminSession = await revalidateServerAdminSession();
  if (!adminSession) {
    return NextResponse.json({ error: 'Unauthorized: Admin MFA authentication required.' }, { status: 401 });
  }
  if (!canAccessModule(adminSession.role, 'overview')) {
    return NextResponse.json({ error: 'Forbidden: Insufficient admin module permission.' }, { status: 403 });
  }

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ dbConnected: false, message: 'Supabase credentials not configured yet.' });
  }

  const [cats, rets, provs, prods, reels, revs, complaints, settings, logs] = await Promise.all([
    supabase.from('categories').select('*').order('display_order', { ascending: true }),
    supabase.from('retailer_profiles').select('*').order('created_at', { ascending: false }).limit(50),
    supabase.from('service_provider_profiles').select('*').order('created_at', { ascending: false }).limit(50),
    supabase.from('products').select('*').order('created_at', { ascending: false }).limit(80),
    supabase.from('product_reels').select('*').order('created_at', { ascending: false }).limit(50),
    supabase.from('provider_reviews').select('*').order('created_at', { ascending: false }).limit(50),
    supabase.from('platform_reports_complaints').select('*').order('created_at', { ascending: false }).limit(50),
    supabase.from('platform_settings').select('*').order('updated_at', { ascending: false }),
    supabase.from('admin_audit_logs').select('*').order('created_at', { ascending: false }).limit(60),
  ]);

  return NextResponse.json({
    dbConnected: true,
    categories: cats.data || [],
    retailers: rets.data || [],
    providers: provs.data || [],
    products: prods.data || [],
    reels: reels.data || [],
    reviews: revs.data || [],
    complaints: complaints.data || [],
    settings: settings.data || [],
    auditLogs: logs.data || [],
  });
}

export async function POST(req: NextRequest) {
  const adminSession = await revalidateServerAdminSession();
  if (!adminSession) {
    return NextResponse.json({ error: 'Unauthorized: Admin MFA authentication required.' }, { status: 401 });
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
  const requiredPermMap: Record<string, string> = {
    upsert_category: 'upsert_category',
    update_merchant_status: 'approve_partner_application',
    moderate_product: 'moderate_listing',
    moderate_reel: 'moderate_listing',
    moderate_review: 'moderate_listing',
    save_platform_setting: 'save_platform_setting',
  };
  const mappedAction = (action && requiredPermMap[action]) || String(action || '');
  if (!canPerformAdminAction(adminSession.role, mappedAction)) {
    return NextResponse.json(
      { error: `Forbidden: Role "${adminSession.role}" cannot perform "${mappedAction}".` },
      { status: 403 }
    );
  }

  try {
    switch (action) {
      case 'upsert_category': {
        const name = String(payload.name || '').trim();
        const slug = String(payload.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
        const category_type = (payload.category_type as 'shop' | 'product' | 'service') || 'shop';
        if (!name) return NextResponse.json({ error: 'Category name is required.' }, { status: 400 });
        const { data, error } = await supabase
          .from('categories')
          .upsert({ slug, name, category_type, is_active: true }, { onConflict: 'slug' })
          .select()
          .single();
        if (error) return NextResponse.json({ error: error.message }, { status: 400 });
        return NextResponse.json({ ok: true, category: data });
      }

      case 'update_merchant_status': {
        const table = payload.merchantType === 'service_provider' ? 'service_provider_profiles' : 'retailer_profiles';
        const id = String(payload.id || '');
        const statusVal = String(payload.status || '');
        if (!id || !statusVal) return NextResponse.json({ error: 'Missing id or status' }, { status: 400 });
        const patch =
          table === 'retailer_profiles'
            ? { kyc_status: statusVal, is_active: statusVal === 'approved', kyc_rejection_reason: payload.note ? String(payload.note) : null }
            : { approval_status: statusVal, is_active: statusVal === 'active' };
        const { data, error } = await supabase.from(table).update(patch).eq('id', id).select().single();
        if (error) return NextResponse.json({ error: error.message }, { status: 400 });
        return NextResponse.json({ ok: true, merchant: data });
      }

      case 'moderate_product': {
        const id = String(payload.id || '');
        const moderation_status = String(payload.moderation_status || 'approved');
        const is_active = moderation_status === 'approved' || moderation_status === 'published';
        const { data, error } = await supabase
          .from('products')
          .update({ moderation_status, is_active, is_approved: is_active })
          .eq('id', id)
          .select()
          .single();
        if (error) return NextResponse.json({ error: error.message }, { status: 400 });
        return NextResponse.json({ ok: true, product: data });
      }

      case 'moderate_reel': {
        const id = String(payload.id || '');
        const moderation_status = String(payload.moderation_status || 'approved');
        const is_active = moderation_status === 'approved' || moderation_status === 'published';
        const { data, error } = await supabase
          .from('product_reels')
          .update({ moderation_status, is_active })
          .eq('id', id)
          .select()
          .single();
        if (error) return NextResponse.json({ error: error.message }, { status: 400 });
        return NextResponse.json({ ok: true, reel: data });
      }

      case 'moderate_review': {
        const id = String(payload.id || '');
        const is_approved = Boolean(payload.is_approved);
        const { data, error } = await supabase
          .from('provider_reviews')
          .update({ is_approved })
          .eq('id', id)
          .select()
          .single();
        if (error) return NextResponse.json({ error: error.message }, { status: 400 });
        return NextResponse.json({ ok: true, review: data });
      }

      case 'save_platform_setting': {
        const setting_name = String(payload.setting_name || '').trim();
        const change_reason = String(payload.change_reason || '').trim();
        if (!setting_name || change_reason.length < 5) {
          return NextResponse.json({ error: 'Setting key and change_reason (>= 5 chars) are required.' }, { status: 400 });
        }
        const { data, error } = await supabase
          .from('platform_settings')
          .upsert(
            {
              setting_name,
              setting_value: payload.setting_value ?? {},
              section_name: String(payload.section_name || 'all'),
              change_reason,
              status: String(payload.status || 'active'),
            },
            { onConflict: 'setting_name' }
          )
          .select()
          .single();
        if (error) return NextResponse.json({ error: error.message }, { status: 400 });
        return NextResponse.json({ ok: true, setting: data });
      }

      default:
        return NextResponse.json({ error: 'Unsupported admin sync action.' }, { status: 400 });
    }
  } catch (err) {
    console.error('POST /api/sync/admin error:', err);
    return NextResponse.json({ error: 'Admin sync mutation failed.' }, { status: 500 });
  }
}
