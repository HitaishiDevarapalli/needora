import { getSupabaseServiceClient } from './server';
import type { UnifiedUserSession } from '@/lib/rbac';
import {canAccessModule,type AdminRoleKey} from '@/lib/admin/rbac';
export function canManageEnquiries(session:UnifiedUserSession){return session.roles.some(role=>['super_admin','admin','moderator','content_manager','verification_manager'].includes(role)&&canAccessModule(role as AdminRoleKey,'enquiries'));}

export async function ownedMerchantIds(userId: string): Promise<string[]> {
  const database = getSupabaseServiceClient();
  if (!database) throw new Error('Database unavailable.');
  const results = await Promise.all([
    database.from('retailer_profiles').select('id').eq('customer_id', userId),
    database.from('service_provider_profiles').select('id').eq('customer_id', userId),
  ]);
  if (results.some(result => result.error)) throw new Error('Unable to verify merchant ownership.');
  return results.flatMap(result => (result.data || []).map(row => row.id));
}

export async function canReadEnquiry(session: UnifiedUserSession, row: Record<string, any>) {
  return row.customer_id === session.userId || canManageEnquiries(session) ||
    (await ownedMerchantIds(session.userId)).includes(row.target_merchant_id);
}

export function mapEnquiry(row: Record<string, any>, merchant?: Record<string, any>) {
  const statuses: Record<string, string> = { open: 'Submitted', quoted: 'Quote Provided', accepted: 'Customer Contacted', declined: 'Closed', closed: 'Closed' };
  return {
    id: row.id, enquiryRef: row.id, businessId: row.target_merchant_id,
    businessName: merchant?.business_name || merchant?.provider_name || '',
    customerName: row.customer?.full_name || '', customerPhone: row.customer?.mobile_number || '',
    requirement: row.enquiry_message, preferredTime: row.preferred_time,
    status: statuses[row.status], merchantResponse: row.response_notes,
    quotationDetails: row.quote_amount_inr == null ? null : String(row.quote_amount_inr),
    category: merchant?.primary_category || '', location: '', date: row.created_at,
    businessPhone: merchant?.contact_phone || '', businessWhatsapp: merchant?.contact_phone || '',
    businessAddress: merchant?.address_line || merchant?.workshop_address || '', createdAt: row.created_at,
  };
}
