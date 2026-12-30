import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';

type PartnerKind = 'retailer' | 'service';

/** Puts a new or updated application in front of everyone who can review it. */
export async function tellReviewers(database: SupabaseClient, kind: PartnerKind, businessName: string, resubmitted: boolean) {
  const reviewers = await database
    .from('admin_users')
    .select('user_id')
    .eq('is_active', true)
    .in('role_key', ['super_admin', 'admin', 'verification_manager']);
  if (reviewers.error || !reviewers.data.length) return false;
  const sent = await database.from('notifications').insert(
    reviewers.data.map((row) => ({
      user_id: row.user_id,
      title: resubmitted ? 'Partner application updated' : 'New partner application',
      message: `${businessName} sent ${kind === 'retailer' ? 'shop' : 'service partner'} details and a KYC document for review.`,
      action_url: '/admin/kyc-review',
    }))
  );
  return !sent.error;
}

/** Tells the partner what was decided and what to do next. */
export async function tellPartner(
  database: SupabaseClient,
  partner: { id: string; userId: string; kind: PartnerKind; name: string; approved: boolean; reason?: string | null }
) {
  const retailer = partner.kind === 'retailer';
  const sent = await database.from('notifications').insert({
    user_id: partner.userId,
    title: partner.approved ? 'You’re approved' : 'Your application needs a change',
    message: partner.approved
      ? `${partner.name} is verified. Your ${retailer ? 'retailer' : 'service partner'} dashboard is open.${retailer ? '' : ' Add your services and prices so customers can book you.'}`
      : `${partner.name}: ${partner.reason || 'the KYC document could not be accepted.'} Update it and send it again.`,
    action_url: `${partner.approved ? '/business' : retailer ? '/partner/retailer' : '/partner/service'}?business=${partner.id}`,
  });
  return !sent.error;
}
