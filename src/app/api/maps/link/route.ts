import { NextRequest, NextResponse } from 'next/server';
import { isShortMapsLink, parseMapsLink } from '@/lib/maps/link';

export const dynamic = 'force-dynamic';

/** Turns a pasted Google Maps link into a position. Only Google's own short links are ever opened. */
export async function GET(request: NextRequest) {
  const link = (request.nextUrl.searchParams.get('url') || '').trim().slice(0, 2000);
  let found = parseMapsLink(link);
  if (!found && isShortMapsLink(link)) {
    try {
      const response = await fetch(link, { redirect: 'manual', signal: AbortSignal.timeout(6000), cache: 'no-store' });
      found = parseMapsLink(response.headers.get('location') || '');
    } catch {
      return NextResponse.json({ error: 'Google Maps didn’t answer. Try again, or find the place on the map.' }, { status: 502 });
    }
  }
  if (!found) {
    return NextResponse.json({ error: 'We couldn’t read a position from that link. Find the place on the map instead.' }, { status: 422 });
  }
  return NextResponse.json(found);
}
