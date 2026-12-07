import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { findPublicPost, publicComments } from '@/lib/supabase/social';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) return NextResponse.json({ error: 'Post not found.' }, { status: 404 });
  try {
    const post = await findPublicPost(id);
    if (!post) return NextResponse.json({ error: 'Post not found.' }, { status: 404 });
    return NextResponse.json({ comments: await publicComments(post.comments, post.foreignKey, id) });
  } catch {
    return NextResponse.json({ error: 'Unable to load comments.' }, { status: 503 });
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerUnifiedSession();
  if (!session) return NextResponse.json({ error: 'Sign in to comment.' }, { status: 401 });
  const { id } = await params;
  const parsed = z.object({ text: z.string().trim().min(1).max(2000), parentId: z.string().uuid().optional() })
    .safeParse(await request.json().catch(() => null));
  if (!z.string().uuid().safeParse(id).success || !parsed.success) return NextResponse.json({ error: 'Invalid comment.' }, { status: 400 });
  try {
    const post = await findPublicPost(id);
    if (!post) return NextResponse.json({ error: 'Post not found.' }, { status: 404 });
    const database = getSupabaseServiceClient()!;
    if (parsed.data.parentId) {
      const parent = await database.from(post.comments).select('id').eq('id', parsed.data.parentId).eq(post.foreignKey, id).maybeSingle();
      if (parent.error || !parent.data) return NextResponse.json({ error: 'Reply target not found in this post.' }, { status: 400 });
    }
    const { data, error } = await database.from(post.comments).insert({
      [post.foreignKey]: id, user_id: session.userId, comment_text: parsed.data.text, parent_id: parsed.data.parentId || null,
    }).select().single();
    if (error) return NextResponse.json({ error: 'Unable to save the comment.' }, { status: 400 });
    return NextResponse.json({ success: true, comment: {
      id: data.id, userName: session.name, text: data.comment_text, createdAt: data.created_at,
    } }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Unable to save the comment.' }, { status: 503 });
  }
}
