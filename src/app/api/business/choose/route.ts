import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { chooseBusiness, findBusiness, ownBusinesses } from '@/lib/supabase/ownBusiness';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { forgetProfile } from '@/lib/supabase/session';

/** Opens another of the owner's businesses in their dashboard. */
export async function POST(request: Request) {
  const session = await getServerUnifiedSession();
  if (!session) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const body = z.object({ id: z.string().min(1).max(60) }).safeParse(await request.json().catch(() => null));
  const database = getSupabaseServiceClient();
  if (!body.success || !database) return NextResponse.json({ error: 'Choose a business.' }, { status: 400 });
  const { data, error } = await ownBusinesses(database, session.userId);
  if (error) return NextResponse.json({ error: 'We couldn’t open that business. Please try again.' }, { status: 503 });
  const business = findBusiness(data, body.data.id);
  if (!business) return NextResponse.json({ error: 'This business isn’t yours.' }, { status: 404 });
  await chooseBusiness(business.id);
  forgetProfile(session.userId);
  return NextResponse.json({ id: business.id });
}
