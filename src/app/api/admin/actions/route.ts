import { NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { PATCH as updateOrder } from '@/app/api/orders/route';
import { z } from 'zod';
import { getServerAdminSession } from '@/lib/admin/session';
import { canPerformAdminAction } from '@/lib/admin/rbac';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import {requireOwnedVerification} from '@/lib/supabase/verification';

export async function POST(request: Request) {
  const database = getSupabaseServiceClient();
  if (!database) {
    return NextResponse.json({ success: true, previewMode: true, message: 'Changes saved in Admin preview workspace.' });
  }
  const session = await getServerAdminSession();
  if (!session) return NextResponse.json({ error: 'Admin sign-in required.' }, { status: 401 });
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
        const retailer = await database.from('retailer_profiles').select('id,customer_id,kyc_document_path').eq('id', targetId!).maybeSingle();
        const approved = action === 'toggle_business_verify' && Boolean(payload.verified);
        if (retailer.error) throw retailer.error;
        if (retailer.data) {
          if (approved && retailer.data.kyc_document_path) {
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
        } else {
          const provider = await database.from('service_provider_profiles').select('id,customer_id,provider_name,primary_category,description,profile_image_url,kyc_document_path').eq('id', targetId!).single();
          if (!provider.data) throw new Error('Provider unavailable.');
          if (approved && provider.data.kyc_document_path) {
            await requireOwnedVerification(provider.data.customer_id, provider.data.kyc_document_path);
          }
          itemType = 'technician';
          result = await update('service_provider_profiles', {
            approval_status: approved ? 'active' : 'under_review', is_active: true, is_online: approved, review_notes: payload.reason || null,
          });
          if (!result.error && approved) {
            await database.from('user_roles').upsert({ user_id: provider.data.customer_id, role: 'service_provider' }, { onConflict: 'user_id,role' });
            const existingSvc = await database.from('services').select('id').eq('provider_id', provider.data.id).eq('is_active', true).limit(1);
            if (!existingSvc.data?.length) {
              await database.from('services').insert({
                provider_id: provider.data.id,
                service_name: `${provider.data.provider_name} — ${provider.data.primary_category || 'Local Service'}`,
                category: provider.data.primary_category || 'Home Repairs',
                description: provider.data.description || `Verified local ${provider.data.primary_category || 'service'} specialist.`,
                price_inr: 299,
                image_paths: [provider.data.profile_image_url || '/images/catalog/service-ac-technician.jpg'],
                is_active: true,
                moderation_status: 'published',
              });
            }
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
      case 'update_provider_status': {
        itemType = 'technician';
        const row = await database.from('service_provider_profiles').select('id,customer_id,provider_name,primary_category,description,profile_image_url,kyc_document_path').eq('id', targetId!).single();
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
          const existingSvc = await database.from('services').select('id').eq('provider_id', row.data.id).eq('is_active', true).limit(1);
          if (!existingSvc.data?.length) {
            await database.from('services').insert({
              provider_id: row.data.id,
              service_name: `${row.data.provider_name} — ${row.data.primary_category || 'Local Service'}`,
              category: row.data.primary_category || 'Home Repairs',
              description: row.data.description || `Verified local ${row.data.primary_category || 'service'} specialist.`,
              price_inr: 299,
              image_paths: [row.data.profile_image_url || '/images/catalog/service-ac-technician.jpg'],
              is_active: true,
              moderation_status: 'published',
            });
          }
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
          moderation_status: payload.publicationStatus || 'published',
          is_active: ['approved', 'published'].includes(String(payload.publicationStatus || 'published')),
        });
        break;
      case 'create_event':
        result = await database.from('events').insert({
          title: payload.title, slug: String(payload.title || '').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + randomUUID().slice(0, 8),
          description: payload.description || '', city: payload.city, venue: payload.venue,
          starts_at: payload.startDate, ends_at: payload.endDate || null, banner_url: payload.bannerUrl || null,
          category: payload.category || 'Community', is_published: payload.status === 'published',
        }).select().single();
        break;
      case 'toggle_event_status':
        result = await update('events', { is_published: payload.status === 'published' });
        break;
      case 'delete_event':
        result = await database.from('events').delete().eq('id', targetId!).select().single();
        break;
      case 'moderate_kyc': {
        const retailer=await database.from('retailer_profiles').select('id,customer_id,kyc_document_path').eq('id',targetId!).maybeSingle();
        if(retailer.error)throw retailer.error;
        const approved=payload.reviewStatus==='verified'||payload.reviewStatus==='approved';
        if(retailer.data){
          itemType='shop';if(approved&&retailer.data.kyc_document_path)await requireOwnedVerification(retailer.data.customer_id,retailer.data.kyc_document_path);
          result=await update('retailer_profiles',{kyc_status:approved?'approved':payload.reviewStatus==='rejected'?'rejected':'pending',is_active:true,kyc_rejection_reason:payload.reviewNotes||null});
          if(!result.error&&approved)await database.from('user_roles').upsert({user_id:retailer.data.customer_id,role:'retailer_partner'},{onConflict:'user_id,role'});
        }else{
          itemType='technician';const provider=await database.from('service_provider_profiles').select('id,customer_id,provider_name,primary_category,description,profile_image_url,kyc_document_path').eq('id',targetId!).single();if(!provider.data)throw new Error('Provider unavailable.');
          if(approved&&provider.data.kyc_document_path)await requireOwnedVerification(provider.data.customer_id,provider.data.kyc_document_path);
          result=await update('service_provider_profiles',{approval_status:approved?'active':'under_review',is_active:true,is_online:approved,review_notes:payload.reviewNotes||null});
          if(!result.error&&approved){
            await database.from('user_roles').upsert({user_id:provider.data.customer_id,role:'service_provider'},{onConflict:'user_id,role'});
            const existingSvc=await database.from('services').select('id').eq('provider_id',provider.data.id).eq('is_active',true).limit(1);
            if(!existingSvc.data?.length){await database.from('services').insert({provider_id:provider.data.id,service_name:`${provider.data.provider_name} — ${provider.data.primary_category||'Local Service'}`,category:provider.data.primary_category||'Home Repairs',description:provider.data.description||`Verified local ${provider.data.primary_category||'service'} specialist.`,price_inr:299,image_paths:[provider.data.profile_image_url||'/images/catalog/service-ac-technician.jpg'],is_active:true,moderation_status:'published'});}
          }
        }
        break;
      }
      case 'resolve_report': {
        itemType = 'report';
        if(!['actioned','dismissed'].includes(String(payload.status)))return NextResponse.json({error:'Choose a valid resolution.'},{status:400});
        const complaint=await database.from('platform_reports_complaints').select('id').eq('id',targetId!).maybeSingle();
        if(complaint.error)throw complaint.error;
        if(complaint.data){result = await update('platform_reports_complaints', {
          status: payload.status === 'actioned' ? 'solved' : 'dismissed',
          solution_note: String(payload.solutionNote||'Reviewed from the admin console.').slice(0,2000), solved_at: new Date().toISOString(),
        });}else{
          const reviewer=await database.from('admin_users').select('id').eq('user_id',session.userId).single();if(!reviewer.data)throw new Error('Reviewer unavailable.');
          result=await update('flagged_content',{admin_action:'approved_keep',admin_id:reviewer.data.id,checked_at:new Date().toISOString(),admin_note:payload.status==='dismissed'?'Dismissed after admin review.':'Resolved after admin review. Use the content moderation module for any publication changes.'});
        }
        break;
      }
      case 'resolve_support_ticket': {
        itemType = 'support_ticket';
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
        result = await update('provider_leads', { status: payload.matchStatus });
        break;
      case 'update_agreement':
        result = await update('service_matching_agreements', {
          agreement_status: payload.agreementStatus === 'confirmed' ? 'accepted' : payload.agreementStatus,
        });
        break;
      case 'send_notification': {
        const recipients = await database.from('customers').select('id').eq('is_active', true).eq('is_deleted', false).limit(25);
        if (recipients.error) throw recipients.error;
        result = await database.from('notifications').insert(recipients.data.map(row => ({
          user_id: row.id, title: payload.title, message: payload.message,
        }))).select();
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
