import { getSupabaseServiceClient } from '@/lib/supabase/server';

export async function checkDatabaseConnection(): Promise<{ connected: boolean; latencyMs?: number; error?: string }> {
  const database = getSupabaseServiceClient();
  if (!database) return { connected: false, error: 'Supabase server credentials are missing.' };
  const start = Date.now();
  try {
    const { error } = await database.from('platform_settings').select('id').limit(0);
    return { connected: !error, latencyMs: Date.now() - start, ...(error ? { error: error.message } : {}) };
  } catch {
    return { connected: false, error: 'Unable to reach Supabase.' };
  }
}
