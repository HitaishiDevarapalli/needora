import { after, NextResponse } from 'next/server';
import { BADGE_SETTING } from '@/lib/supabase/goldBadge';
import { deliverPushes } from '@/lib/push';
import { randomUUID } from 'crypto';
import { PATCH as updateOrder } from '@/app/api/orders/route';
import { z } from 'zod';
import { getServerAdminSession } from '@/lib/admin/session';
import { canPerformAdminAction } from '@/lib/admin/rbac';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import {requireOwnedVerification} from '@/lib/supabase/verification';
import { tellPartner } from '@/lib/supabase/partnerReview';

const NO_DOCUMENT = 'There’s no KYC document on file. Ask the partner to upload one before approving.';

export async function POST(request: Request) {
  after(deliverPushes);
  const session = await getServerAdminSession();
  if (!session) return NextResponse.json({ error: 'Admin sign-in required.' }, { status: 401 });
  const database = getSupabaseServiceClient();
  if (!database) {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  }
  const parsed = z.object({
    action: z.string(), targetId: z.string().uuid().optional(),
    payload: z.record(z.string(), z.unknown()).default({}),
  }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid action payload.' }, { status: 400 });
  const { action, targetId, payload } = parsed.data;
  if (!canPerformAdminAction(session.role, action)) return NextResponse.json({ error: 'Action access denied.' }, { status: 403 });
  try {
    let result;
    let itemType = 'setting';
    const update = (table: string, values: Record<string, unknown>, key = 'id') =>
      database.from(table).update(values).eq(key, targetId!).select().single();
    const createActions = ['create_category', 'create_event', 'send_notification', 'update_platform_settings'];
    if (!targetId && !createActions.includes(action)) return NextResponse.json({ error: 'Select a target record.' }, { status: 400 });
    switch (action) {
      case 'admin_update_order_status':
        // The order's own history records who changed it.
        return updateOrder(new Request(request.url, {
          method: 'PATCH', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ orderId: targetId, status: payload.status, note: 'Updated by admin' }),
        }));
      case 'toggle_user_status':
        itemType = 'customer';
        result = await update('customers', { is_active: payload.status === 'active' });
        break;
      case 'delete_user':
        itemType = 'customer';
        result = await update('customers', { is_active: false, is_deleted: true, deleted_at: new Date().toISOString() });
        break;
      case 'toggle_business_verify':
      case 'reject_partner_application': {
        const retailer = await database.from('retailer_profiles').select('id,customer_id,business_name,kyc_document_path').eq('id', targetId!).maybeSingle();
        const approved = action === 'toggle_business_verify' && Boolean(payload.verified);
        if (retailer.error) throw retailer.error;
        if (retailer.data) {
          if (approved) {
            if (!retailer.data.kyc_document_path) return NextResponse.json({ error: NO_DOCUMENT }, { status: 400 });
            await requireOwnedVerification(retailer.data.customer_id, retailer.data.kyc_document_path);
          }
          itemType = 'shop';
          result = await update('retailer_profiles', {
            kyc_status: approved ? 'approved' : action === 'reject_partner_application' ? 'rejected' : 'pending',
            is_active: true, kyc_rejection_reason: payload.reason || null,
          });
          if (!result.error && approved) {
            await database.from('user_roles').upsert({ user_id: retailer.data.customer_id, role: 'retailer_partner' }, { onConflict: 'user_id,role' });
          }
          if (!result.error && (approved || action === 'reject_partner_application')) {
            await tellPartner(database, { id: retailer.data.id, userId: retailer.data.customer_id, kind: 'retailer', name: retailer.data.business_name, approved, reason: payload.reason as string });
          }
        } else {
          const provider = await database.from('service_provider_profiles').select('id,customer_id,provider_name,kyc_document_path').eq('id', targetId!).single();
          if (!provider.data) throw new Error('Provider unavailable.');
          if (approved) {
            if (!provider.data.kyc_document_path) return NextResponse.json({ error: NO_DOCUMENT }, { status: 400 });
            await requireOwnedVerification(provider.data.customer_id, provider.data.kyc_document_path);
          }
          itemType = 'technician';
          result = await update('service_provider_profiles', {
            approval_status: approved ? 'active' : 'under_review', is_active: true, is_online: approved, review_notes: payload.reason || null,
          });
          if (!result.error && (approved || action === 'reject_partner_application')) {
            await tellPartner(database, { id: provider.data.id, userId: provider.data.customer_id, kind: 'service', name: provider.data.provider_name, approved, reason: payload.reason as string });
          }
          if (!result.error && approved) {
            await database.from('user_roles').upsert({ user_id: provider.data.customer_id, role: 'service_provider' }, { onConflict: 'user_id,role' });
          }
        }
        break;
      }
      case 'update_business_status': {
        itemType = 'shop';
        const row = await database.from('retailer_profiles').select('customer_id,kyc_document_path').eq('id', targetId!).single();
        if (!row.data) throw new Error('Retailer unavailable.');
        if (payload.status === 'active' && row.data.kyc_document_path) {
          await requireOwnedVerification(row.data.customer_id, row.data.kyc_document_path);
        }
        result = await update('retailer_profiles', { is_active: payload.status === 'active', kyc_status: payload.status === 'active' ? 'approved' : 'suspended' });
        if (!result.error && payload.status === 'active') {
          await database.from('user_roles').upsert({ user_id: row.data.customer_id, role: 'retailer_partner' }, { onConflict: 'user_id,role' });
        }
        break;
      }
      case 'remove_public_photo': {
        const cover = payload.which === 'cover';
        const shop = await database.from('retailer_profiles').select('id,business_id,logo_url,cover_image_url').eq('id', targetId!).maybeSingle();
        const partner = shop.data ? null : (await database.from('service_provider_profiles').select('id,business_id,profile_image_url,cover_image_url').eq('id', targetId!).maybeSingle()).data;
        const row = shop.data || partner;
        if (!row) return NextResponse.json({ error: 'This business could not be found.' }, { status: 404 });
        itemType = shop.data ? 'shop' : 'technician';
        const photo = cover ? row.cover_image_url : shop.data ? shop.data.logo_url : partner!.profile_image_url;
        result = await update(shop.data ? 'retailer_profiles' : 'service_provider_profiles', { [cover ? 'cover_image_url' : shop.data ? 'logo_url' : 'profile_image_url']: null });
        // A business that also has the other kind of record shows the same photo there.
        if (!result.error && photo && row.business_id) {
          const other = shop.data ? 'service_provider_profiles' : 'retailer_profiles';
          const column = cover ? 'cover_image_url' : shop.data ? 'profile_image_url' : 'logo_url';
          const also = await database.from(other).update({ [column]: null }).eq('business_id', row.business_id).eq(column, photo);
          if (also.error) return NextResponse.json({ error: 'The photo was removed from one page only. Please try again.' }, { status: 503 });
        }
        break;
      }
      case 'set_gold_badge': {
        const level = ['silver', 'gold', 'diamond'].includes(String(payload.level)) ? String(payload.level) : null;
        const gold = level === 'gold';
        const shop = await database.from('retailer_profiles').select('id,customer_id').eq('id', targetId!).maybeSingle();
        const partner = shop.data || (await database.from('service_provider_profiles').select('id,customer_id').eq('id', targetId!).maybeSingle()).data;
        if (!partner) return NextResponse.json({ error: 'This business could not be found.' }, { status: 404 });
        itemType = shop.data ? 'shop' : 'technician';
        result = await update(shop.data ? 'retailer_profiles' : 'service_provider_profiles', { is_gold: gold });
        if (result.error && /is_gold/.test(result.error.message)) return NextResponse.json({ error: 'The gold badge is not set up yet. Run the latest SQL file in Supabase first.' }, { status: 503 });
        if (!result.error) {
          const name = BADGE_SETTING + targetId;
          const kept = level && !gold
            ? await database.from('platform_settings').upsert({ setting_name: name, setting_value: { level }, change_reason: 'Badge given in the admin console' }, { onConflict: 'setting_name' })
            : await database.from('platform_settings').delete().eq('setting_name', name);
          if (kept.error) return NextResponse.json({ error: 'The badge could not be saved. Please try again.' }, { status: 503 });
        }
        if (!result.error && level) await database.from('notifications').insert({ user_id: partner.customer_id, title: `You have the Needora ${level} badge`, message: `Customers now see a ${level} badge next to your business name.` });
        break;
      }
      case 'update_provider_status': {
        itemType = 'technician';
        const row = await database.from('service_provider_profiles').select('id,customer_id,provider_name,kyc_document_path').eq('id', targetId!).single();
        if (!row.data) throw new Error('Provider unavailable.');
        if (payload.serviceStatus === 'active' && row.data.kyc_document_path) {
          await requireOwnedVerification(row.data.customer_id, row.data.kyc_document_path);
        }
        const activating = payload.serviceStatus === 'active';
        result = await update('service_provider_profiles', {
          approval_status: payload.serviceStatus,
          is_active: activating,
          ...(activating ? { is_online: true } : {}),
        });
        if (!result.error && activating) {
          await database.from('user_roles').upsert({ user_id: row.data.customer_id, role: 'service_provider' }, { onConflict: 'user_id,role' });
        }
        break;
      }
      case 'update_product_status':
        itemType = 'product';
        result = await update('products', {
          moderation_status: payload.listingStatus || 'published',
          is_active: ['approved', 'published'].includes(String(payload.listingStatus || 'published')),
          ...(payload.availabilityStatus ? { is_available: payload.availabilityStatus === 'available', in_stock: payload.availabilityStatus === 'available' } : {}),
        });
        break;
      case 'create_category': {
        const name = String(payload.name || '').trim();
        if (!name) return NextResponse.json({ error: 'Category name required.' }, { status: 400 });
        result = await database.from('categories').insert({
          name, slug: String(payload.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-')),
          category_type: payload.categoryType || 'shop',
        }).select().single();
        break;
      }
      case 'moderate_reel':
        itemType = 'video_reel';
        result = await update('product_reels', {
          // The database has no 'removed': a reel taken down is archived.
          moderation_status: payload.publicationStatus === 'removed' ? 'archived' : payload.publicationStatus || 'published',
          is_active: ['approved', 'published'].includes(String(payload.publicationStatus || 'published')),
        });
        break;
      case 'create_event': {
        const price = Number(payload.price || 0);
        if (!Number.isFinite(price) || price < 0 || price > 100000) return NextResponse.json({ error: 'Enter an entry fee between ₹0 and ₹1,00,000.' }, { status: 400 });
        const slug = String(payload.title || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80) || 'event';
        // A second event with the same title gets a short ending.
        const taken = await database.from('events').select('id').eq('slug', slug).maybeSingle();
        result = await database.from('events').insert({
          title: payload.title, slug: taken.data || taken.error ? `${slug}-${randomUUID().slice(0, 4)}` : slug,
          description: payload.description || '', city: payload.city, venue: payload.venue,
          starts_at: payload.startDate, ends_at: payload.endDate || null, banner_url: payload.bannerUrl || null,
          category: payload.category || 'Community', is_published: payload.status === 'published',
          ...(price ? { price_inr: price } : {}),
        }).select().single();
        break;
      }
      case 'toggle_event_status':
        result = await update('events', { is_published: payload.status === 'published' });
        break;
      case 'delete_event': {
        // Before the registration table exists there is nothing to protect.
        const signUps = await database.from('event_registrations').select('id', { count: 'exact' }).eq('event_id', targetId!).limit(1);
        if (signUps.data?.length) return NextResponse.json({ error: 'People have registered for this event. Unpublish it instead, so their details and payments are kept.' }, { status: 409 });
        result = await database.from('events').delete().eq('id', targetId!).select().single();
        break;
      }
      case 'moderate_kyc': {
        const approved = payload.reviewStatus === 'verified' || payload.reviewStatus === 'approved';
        const rejected = payload.reviewStatus === 'rejected';
        const reason = String(payload.reviewNotes || '').trim().slice(0, 1000);
        if (rejected && !reason) return NextResponse.json({ error: 'Tell the partner what to fix before rejecting.' }, { status: 400 });
        const retailer = await database.from('retailer_profiles').select('id,customer_id,business_name,kyc_document_path').eq('id', targetId!).maybeSingle();
        if (retailer.error) throw retailer.error;
        const provider = retailer.data ? null
          : await database.from('service_provider_profiles').select('id,customer_id,provider_name,kyc_document_path').eq('id', targetId!).single();
        const partner = retailer.data || provider?.data;
        if (!partner) throw new Error('Partner unavailable.');
        if (approved) {
          if (!partner.kyc_document_path) return NextResponse.json({ error: NO_DOCUMENT }, { status: 400 });
          await requireOwnedVerification(partner.customer_id, partner.kyc_document_path);
        }
        itemType = retailer.data ? 'shop' : 'technician';
        // The partner sees this reason, so an approval clears it.
        result = retailer.data
          ? await update('retailer_profiles', { kyc_status: approved ? 'approved' : rejected ? 'rejected' : 'pending', is_active: true, kyc_rejection_reason: approved ? null : reason || null })
          : await update('service_provider_profiles', { approval_status: approved ? 'active' : 'under_review', is_active: true, is_online: approved, review_notes: approved ? null : reason || null });
        if (!result.error && approved) {
          await database.from('user_roles').upsert({ user_id: partner.customer_id, role: retailer.data ? 'retailer_partner' : 'service_provider' }, { onConflict: 'user_id,role' });
        }
        if (!result.error && (approved || rejected)) {
          await tellPartner(database, {
            id: targetId!, userId: partner.customer_id, kind: retailer.data ? 'retailer' : 'service',
            name: retailer.data?.business_name || provider?.data?.provider_name || 'Your business', approved, reason,
          });
        }
        break;
      }
      case 'resolve_report': {
        itemType = 'report';
        if(!['actioned','dismissed'].includes(String(payload.status)))return NextResponse.json({error:'Choose a valid resolution.'},{status:400});
        const complaint=await database.from('platform_reports_complaints').select('id').eq('id',targetId!).maybeSingle();
        if(complaint.error)throw complaint.error;
        if(complaint.data){result = await update('platform_reports_complaints', {
          status: payload.status === 'actioned' ? 'solved' : 'closed',
          solution_note: String(payload.solutionNote||'Reviewed from the admin console.').slice(0,2000), solved_at: new Date().toISOString(),
        });}else{
          const reviewer=await database.from('admin_users').select('id').eq('user_id',session.userId).single();if(!reviewer.data)throw new Error('Reviewer unavailable.');
          result=await update('flagged_content',{admin_action:'approved_keep',admin_id:reviewer.data.id,checked_at:new Date().toISOString(),admin_note:payload.status==='dismissed'?'Dismissed after admin review.':'Resolved after admin review. Use the content moderation module for any publication changes.'});
        }
        break;
      }
      case 'resolve_support_ticket': {
        itemType = 'complaint';
        const nextStatus = String(payload.status || '');
        if (!['open', 'in_review', 'resolved', 'closed'].includes(nextStatus)) {
          return NextResponse.json({ error: 'Choose a valid ticket status.' }, { status: 400 });
        }
        const reviewer = await database.from('admin_users').select('id').eq('user_id', session.userId).maybeSingle();
        result = await update('support_tickets', {
          status: nextStatus,
          admin_resolution_notes: payload.adminResolutionNotes ? String(payload.adminResolutionNotes).slice(0, 2000) : null,
          resolved_by_admin_id: reviewer.data?.id || null,
          resolved_at: ['resolved', 'closed'].includes(nextStatus) ? new Date().toISOString() : null,
          updated_at: new Date().toISOString(),
        });
        break;
      }
      case 'update_match':
        if (!['accepted', 'declined', 'expired'].includes(String(payload.matchStatus))) return NextResponse.json({ error: 'Choose a valid request status.' }, { status: 400 });
        result = await update('provider_leads', { status: payload.matchStatus });
        break;
      case 'update_agreement':
        result = await update('service_matching_agreements', {
          agreement_status: payload.agreementStatus === 'confirmed' ? 'accepted' : payload.agreementStatus,
        });
        break;
      case 'send_notification': {
        const title = String(payload.title || '').trim();
        const message = String(payload.message || '').trim();
        if (!title || !message) return NextResponse.json({ error: 'Add a title and a message.' }, { status: 400 });
        // Everyone active receives it, read and written in pages.
        const pageSize = 500;
        let delivered = 0;
        for (let from = 0; ; from += pageSize) {
          const recipients = await database.from('customers').select('id').eq('is_active', true).eq('is_deleted', false)
            .order('id').range(from, from + pageSize - 1);
          if (recipients.error) throw recipients.error;
          if (recipients.data.length) {
            const sent = await database.from('notifications').insert(recipients.data.map(row => ({ user_id: row.id, title, message })));
            if (sent.error) throw sent.error;
            delivered += recipients.data.length;
          }
          if (recipients.data.length < pageSize) break;
        }
        result = { data: { delivered }, error: null };
        break;
      }
      case 'update_admin_role':
        if (targetId === session.userId) return NextResponse.json({ error: 'Self role changes are prohibited.' }, { status: 403 });
        itemType = 'admin';
        result = await update('admin_users', { role_key: payload.role }, 'user_id');
        break;
      case 'update_platform_settings':
        if (!payload.key) return NextResponse.json({ error: 'Setting key required.' }, { status: 400 });
        result = await database.from('platform_settings').upsert({
          setting_name: payload.key, setting_value: payload.value ?? {},
          change_reason: payload.description || 'Updated in the admin console',
        }, { onConflict: 'setting_name' }).select().single();
        break;
      default:
        return NextResponse.json({ error: 'Unsupported admin action.' }, { status: 400 });
    }
    if (result.error) return NextResponse.json({ error: result.error.message }, { status: 400 });
    const admin = await database.from('admin_users').select('id').eq('user_id', session.userId).maybeSingle();
    let auditLogged = false;
    if (admin.data) {
      const audit = await database.from('admin_audit_logs').insert({
        admin_id: admin.data.id, action_done: action, item_type: itemType,
        item_id: targetId || null, change_details: payload,
      });
      auditLogged = !audit.error;
    }
    return NextResponse.json({ success: true, message: 'Changes saved.', record: result.data, auditLogged });
  } catch(error) {
    return NextResponse.json({ error: error instanceof Error && /verification document|Upload your/.test(error.message)?error.message:'Unable to save the admin action.' }, { status: 400 });
  }
}
