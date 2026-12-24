import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const page = Math.max(1, Number(params.get('page')) || 1);
  const limit = Math.max(1, Math.min(50, Number(params.get('limit')) || 10));
  const database = getSupabaseServiceClient();
  if (!database) {
    return NextResponse.json({
      dbConnected: false,
      data: [],
      pagination: { total: 0, page, limit, totalPages: 0 },
    });
  }
  const { data, error, count } = await database.from('community_posts')
    .select('*, author:customers!community_posts_customer_id_fkey(full_name,avatar_url), likes:community_post_likes(user_id), comments:community_post_comments(id,comment_text,created_at,author:customers!community_post_comments_user_id_fkey(full_name))', { count: 'exact' })
    .eq('is_active', true).eq('moderation_status', 'approved').order('created_at', { ascending: false })
    .range((page - 1) * limit, page * limit - 1);
  if (error) return NextResponse.json({ error: 'Unable to load posts.' }, { status: 503 });
  return NextResponse.json({ dbConnected: true, data: (data || []).map(row => ({
    id: row.id, businessId: '', businessName: row.author?.full_name || 'Needora Member', authorName: row.author?.full_name || 'Needora Member',
    content: row.content, imageUrl: row.image_url, createdAt: row.created_at,
    likes: (row.likes || []).map((like: Record<string, any>) => like.user_id),
    comments: (row.comments || []).map((comment: Record<string, any>) => ({
      id: comment.id, text: comment.comment_text, userName: comment.author?.full_name || 'Member', createdAt: comment.created_at,
    })),
  })), pagination: { total: count, page, limit, totalPages: Math.ceil((count || 0) / limit) } });
}

export async function POST(request: Request) {
  const session = await getServerUnifiedSession();
  if (!session) return NextResponse.json({ error: 'Sign in to publish a post.' }, { status: 401 });
  const parsed = z.object({
    content: z.string().trim().min(1).max(5000),
    imageUrl: z.string().trim().regex(/^https:\/\/[^\s/$.?#].[^\s]*$/i, 'Provide a valid HTTPS image URL.').max(2000).optional(),
  }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Provide post content and a valid uploaded image URL.' }, { status: 400 });
  const database = getSupabaseServiceClient();
  if (!database) return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  const { data, error } = await database.from('community_posts').insert({
    customer_id: session.userId, content: parsed.data.content, image_url: parsed.data.imageUrl || null,
  }).select().single();
  if (error) return NextResponse.json({ error: 'Unable to save the post.' }, { status: 400 });
  return NextResponse.json({ success: true, post: {
    id: data.id, businessId: '', businessName: session.name, authorName: session.name,
    content: data.content, imageUrl: data.image_url, likes: [], comments: [], createdAt: data.created_at,
  } }, { status: 201 });
}
