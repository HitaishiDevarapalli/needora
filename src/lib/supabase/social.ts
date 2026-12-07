import { getSupabaseServiceClient } from './server';

export async function findPublicPost(id: string) {
  const database = getSupabaseServiceClient();
  if (!database) throw new Error('Database unavailable.');
  const post = await database.from('community_posts').select('id').eq('id', id).eq('is_active', true).eq('moderation_status', 'approved').maybeSingle();
  if (post.error) throw post.error;
  if (post.data) return { kind: 'post' as const, comments: 'community_post_comments', foreignKey: 'post_id' };
  const reel = await database.from('product_reels').select('id, retailer:retailer_profiles(is_active,kyc_status), provider:service_provider_profiles(is_active,approval_status)')
    .eq('id', id).eq('is_active', true).in('moderation_status', ['approved', 'published']).maybeSingle();
  if (reel.error) throw reel.error;
  const row = reel.data as Record<string, any> | null;
  if (row && ((row.retailer?.is_active && row.retailer.kyc_status === 'approved') ||
      (row.provider?.is_active && row.provider.approval_status === 'active'))) {
    return { kind: 'reel' as const, comments: 'reel_comments', foreignKey: 'reel_id' };
  }
  return null;
}

export async function publicComments(table: string, key: string, id: string) {
  const database = getSupabaseServiceClient();
  if (!database) throw new Error('Database unavailable.');
  const result = await database.from(table).select('*').eq(key, id).order('created_at').limit(100);
  if (result.error) throw result.error;
  const ids = [...new Set((result.data || []).map(row => row.user_id))];
  const authors = ids.length
    ? await database.from('customers').select('id,full_name').in('id', ids)
    : { data: [], error: null };
  if (authors.error) throw authors.error;
  return (result.data || []).map(row => ({
    id: row.id, parentId: row.parent_id, userName: authors.data?.find(author => author.id === row.user_id)?.full_name || 'Customer',
    text: row.comment_text, createdAt: row.created_at,
  }));
}
