import { NextResponse } from 'next/server';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { getSupabaseServiceClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const database = getSupabaseServiceClient();
  if (!database) {
    return NextResponse.json({
      notifications: [
        {
          id: 'welcome-notif-1',
          title: 'Welcome to Needora Nidamanuru',
          message: 'Explore verified neighbourhood shops, products, and home services with ₹0 platform commission.',
          read: false,
          link: '/explore',
          createdAt: new Date().toISOString(),
        },
      ],
    });
  }
  const session = await getServerUnifiedSession();
  if (!session) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const { data, error } = await database.from('notifications').select('*')
    .eq('user_id', session.userId).order('created_at', { ascending: false }).limit(30);
  if (error) return NextResponse.json({ error: 'Unable to load notifications.' }, { status: 503 });
  return NextResponse.json({ notifications: data.map(notification => ({
    id: notification.id, title: notification.title, message: notification.message,
    read: notification.is_read, link: notification.action_url, createdAt: notification.created_at,
  })) });
}

export async function PATCH(request: Request) {
  const session = await getServerUnifiedSession();
  if (!session) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const database = getSupabaseServiceClient();
  if (!database) return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  const body = await request.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  let query = database.from('notifications').update({ is_read: true }).eq('user_id', session.userId);
  if (body.notificationId) query = query.eq('id', body.notificationId);
  const { error } = await query;
  if (error) return NextResponse.json({ error: 'Unable to update notifications.' }, { status: 503 });
  return NextResponse.json({ success: true });
}
