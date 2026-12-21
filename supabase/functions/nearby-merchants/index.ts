import { createClient } from '@supabase/supabase-js';
import { parseNearbySearch, readNearbyMerchants } from '../_shared/directory.ts';
import { internalRead } from '../_shared/internal-read.ts';

const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const url = Deno.env.get('SUPABASE_URL');
const database = url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;

Deno.serve(internalRead(key, async request => {
  const search = parseNearbySearch(new URL(request.url).searchParams);
  if (!search) return Response.json({ error: 'Invalid nearby search parameters.' }, { status: 400 });
  const data = database ? await readNearbyMerchants(database, search) : null;
  return data
    ? Response.json(data)
    : Response.json({ error: 'Unable to load nearby merchants.' }, { status: 503 });
}));
