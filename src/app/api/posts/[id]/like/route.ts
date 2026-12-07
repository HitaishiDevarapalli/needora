import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { findPublicPost } from '@/lib/supabase/social';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerUnifiedSession();
  if (!session) return NextResponse.json({ error: 'Sign in to like a post.' }, { status: 401 });
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) return NextResponse.json({ error: 'Post not found.' }, { status: 404 });
  try {
    const post = await findPublicPost(id);
    if (!post) return NextResponse.json({ error: 'Post not found.' }, { status: 404 });
    const database = getSupabaseServiceClient()!;
    const { data, error } = await database.rpc('needora_toggle_post_like', { p_customer_id: session.userId, p_post_id: id, p_kind: post.kind });
    if (error) return NextResponse.json({ error: 'Unable to update the like.' }, { status: 400 });
    return NextResponse.json({ success: true, liked: data, userId: session.userId });
  } catch {
    return NextResponse.json({ error: 'Unable to update the like.' }, { status: 503 });
  }
}
