import { createClient } from '@supabase/supabase-js';
import { readCategories } from '../_shared/directory.ts';
import { internalRead } from '../_shared/internal-read.ts';

const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const url = Deno.env.get('SUPABASE_URL');
const database = url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;

Deno.serve(internalRead(key, async () => {
  const data = database ? await readCategories(database) : null;
  return data
    ? Response.json(data)
    : Response.json({ error: 'Unable to load categories.' }, { status: 503 });
}));
