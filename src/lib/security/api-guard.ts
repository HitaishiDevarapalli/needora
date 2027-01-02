import { createHmac } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServiceClient } from '@/lib/supabase/server';

export function apiRatePolicy(path: string, method: string) {
  if (path === '/api/webhooks/razorpay') return null; // Signed gateway retries must reach signature verification.
  if (method === 'OPTIONS' || method === 'HEAD') return null;
  if (path === '/api/admin/mfa') return { bucket: 'admin-mfa', limit: 10, seconds: 300 };
  if (path === '/api/admin/google-session') return { bucket: 'admin-google', limit: 10, seconds: 60 };
  if (path.startsWith('/api/maps/')) return { bucket: 'maps', limit: 90, seconds: 60 };
  if (path === '/api/dora/chat') return { bucket: 'dora', limit: 20, seconds: 60 };
  if (path === '/api/business/read-list') return { bucket: 'read-list', limit: 10, seconds: 60 };
  if (path === '/api/voice/transcribe') return { bucket: 'voice', limit: 20, seconds: 60 };
  if (path === '/api/business/stock') return { bucket: 'stock', limit: 40, seconds: 60 };
  if (method === 'GET') return null;
  if (path === '/api/auth/register' || path === '/api/auth/resend') return { bucket: 'auth-email', limit: 10, seconds: 600 };
  if (path === '/api/auth/otp') return { bucket: 'auth-otp', limit: 12, seconds: 600 }; // Every code is a paid text message.
  if (path.startsWith('/api/auth/') || path === '/api/admin/auth') return { bucket: 'auth', limit: 60, seconds: 60 };
  if (path === '/api/newsletter') return { bucket: 'newsletter', limit: 10, seconds: 3600 };
  return { bucket: 'writes', limit: 120, seconds: 60 };
}

const instanceLimits = new Map<string, { hits: number; until: number }>();

// Database-wide enforcement is opt-in until the separately reviewed migration is applied.
function consumeInstanceLimit(key: string, limit: number, seconds: number) {
  const now = Date.now();
  if (instanceLimits.size >= 10000) for (const [id, item] of instanceLimits) if (item.until <= now) instanceLimits.delete(id);
  const previous = instanceLimits.get(key);
  const current = previous && previous.until > now ? previous : { hits: 0, until: now + seconds * 1000 };
  current.hits++;
  instanceLimits.set(key, current);
  return { allowed: current.hits <= limit, retry_after: Math.max(1, Math.ceil((current.until - now) / 1000)) };
}

/**
 * Browsers set Origin and Host themselves, so a page on another site cannot make
 * them agree. nextUrl.origin is not usable alone: it reports the address the
 * server is bound to (for example 0.0.0.0), not the one the visitor typed.
 */
function isSameOrigin(request: NextRequest, origin: string) {
  if (origin === request.nextUrl.origin) return true;
  try {
    const { protocol, host } = new URL(origin);
    return /^https?:$/.test(protocol) && host === request.headers.get('host')?.toLowerCase();
  } catch {
    return false;
  }
}

export async function enforceApiGuard(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method) && path !== '/api/webhooks/razorpay') {
    const origin = request.headers.get('origin');
    if (origin && !isSameOrigin(request, origin)) {
      return NextResponse.json({ error: 'Cross-origin request rejected.' }, { status: 403 });
    }
  }
  const policy = apiRatePolicy(path, request.method);
  if (!policy) return null;
  const secret = process.env.RATE_LIMIT_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || 'needora-instance-guard';
  const database = getSupabaseServiceClient();
  // Vercel supplies the trusted client address. Never use a cookie's unverified JWT as a rate-limit identity.
  const ip = (request.headers.get('x-vercel-forwarded-for') || request.headers.get('x-forwarded-for') || 'local').split(',')[0].trim();
  const key = createHmac('sha256', secret).update(ip).digest('hex');
  try {
    if (!database || process.env.NEEDORA_SECURITY_MIGRATION_READY !== '1') {
      const result = consumeInstanceLimit(policy.bucket + ':' + key, policy.limit, policy.seconds);
      return result.allowed ? null : NextResponse.json({ error: 'Too many requests. Please try again shortly.' }, { status: 429, headers: { 'Retry-After': String(result.retry_after), 'Cache-Control': 'no-store' } });
    }
    const result = await database.rpc('needora_consume_rate_limit', {
      p_bucket: policy.bucket, p_key_hash: key, p_limit: policy.limit, p_window_seconds: policy.seconds,
    });
    if (result.error || !result.data?.[0]) {
      const fallback = consumeInstanceLimit(policy.bucket + ':' + key, policy.limit, policy.seconds);
      return fallback.allowed ? null : NextResponse.json({ error: 'Too many requests. Please try again shortly.' }, { status: 429, headers: { 'Retry-After': String(fallback.retry_after), 'Cache-Control': 'no-store' } });
    }
    if (!result.data[0].allowed) return NextResponse.json({ error: 'Too many requests. Please try again shortly.' }, {
      status: 429, headers: { 'Retry-After': String(result.data[0].retry_after), 'Cache-Control': 'no-store' },
    });
    return null;
  } catch {
    const fallback = consumeInstanceLimit(policy.bucket + ':' + key, policy.limit, policy.seconds);
    return fallback.allowed ? null : NextResponse.json({ error: 'Too many requests. Please try again shortly.' }, { status: 429, headers: { 'Retry-After': String(fallback.retry_after), 'Cache-Control': 'no-store' } });
  }
}
