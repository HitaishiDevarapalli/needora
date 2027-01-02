import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { portalOf } from '@/lib/auth/portal';
import { safeReturnPath } from '@/lib/auth/navigation';
import { finishAdminGoogle } from '@/lib/auth/finish-admin-google';
import { POST as establishSession } from '../session/route';

const flowCookie = process.env.NODE_ENV === 'production' ? '__Host-needora_oauth' : 'needora_oauth';
const start = z.object({ action:z.literal('start'), admin:z.boolean(), next:z.string().max(1024).nullable() });
const finish = z.object({ action:z.literal('finish'), code:z.string().min(8).max(2048) });
const pending = z.object({ verifier:z.string().max(512), admin:z.boolean(), next:z.string(), expires:z.number() });
const fail = (error:string,status:number) => NextResponse.json({error},{status,headers:{'Cache-Control':'no-store'}});

// The SDK owns PKCE generation and exchange. Each request gets isolated storage.
function pkceClient(url: string, key: string) {
  const storage = new Map<string, string>();
  const client = createClient(url, key, {auth: {
    storageKey: 'needora', flowType: 'pkce', persistSession: true,
    detectSessionInUrl: false, autoRefreshToken: false,
    storage: {getItem: name => storage.get(name) ?? null,
      setItem: (name, value) => { storage.set(name, value); },
      removeItem: name => { storage.delete(name); }},
  }});
  return {client, storage};
}

async function googleIsOn(url: string, key: string) {
  const settings = await fetch(url+'/auth/v1/settings',{headers:{apikey:key},cache:'no-store',signal:AbortSignal.timeout(7000)});
  return settings.ok && Boolean((await settings.json()).external?.google);
}

/** Whether to show the Google button. */
export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const enabled = Boolean(url && key && await googleIsOn(url, key).catch(() => false));
  return NextResponse.json({ enabled }, { headers: { 'Cache-Control': 'public, max-age=60' } });
}

export async function POST(request: Request) {
  const origin = new URL(request.url).origin;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return fail('Google sign-in is temporarily unavailable.',503);
  if (request.headers.get('origin') !== origin || !request.headers.get('content-type')?.startsWith('application/json'))
    return fail('Start sign-in on this site.',403);
  const body = z.discriminatedUnion('action',[start,finish]).safeParse(await request.json().catch(()=>null));
  if (!body.success) return fail('Please start a new sign-in.',400);
  const jar = await cookies();
  try {
    if (body.data.action === 'start') {
      if (!await googleIsOn(url, key))
        return fail('Google sign-in is not enabled yet. Please try again later.',503);
      const auth = pkceClient(url, key);
      const { data, error } = await auth.client.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: origin + '/auth/callback', skipBrowserRedirect: true,
          scopes: 'openid email profile', queryParams: { prompt: 'select_account' } },
      });
      const verifier = auth.storage.get('needora-code-verifier');
      if (error || !data.url || !verifier) return fail('Unable to start Google sign-in.', 503);
      const flow = {verifier,admin:body.data.admin,next:safeReturnPath(body.data.next,''),expires:Date.now()+600000};
      jar.set(flowCookie,Buffer.from(JSON.stringify(flow)).toString('base64url'),{
        secure:process.env.NODE_ENV==='production',httpOnly:true,sameSite:'lax',path:'/',maxAge:600,
      });
      return NextResponse.json({url:data.url},{headers:{'Cache-Control':'no-store'}});
    }
    const value = jar.get(flowCookie)?.value;
    if (!value) return fail('This sign-in has expired. Please continue with Google again.',401);
    jar.delete(flowCookie);
    const flow = pending.safeParse(JSON.parse(Buffer.from(value,'base64url').toString('utf8')));
    if (!flow.success || flow.data.expires <= Date.now()) return fail('Please restart Google sign-in.',401);
    const auth = pkceClient(url, key);
    // Cookies issued by the previous version contain the raw verifier.
    const stored = flow.data.verifier;
    auth.storage.set('needora-code-verifier', stored.startsWith('"') ? stored : JSON.stringify(stored));
    const { data: exchange, error } = await auth.client.auth.exchangeCodeForSession(body.data.code);
    if (error || !exchange.session) return fail('Google sign-in expired or was already used. Please try again.',401);
    const session = exchange.session;
    if (!session.access_token || !session.refresh_token || !session.provider_token) return fail('Missing Google identity. Please try again.',401);
    if (flow.data.admin) return finishAdminGoogle(session);
    const result = await establishSession(new Request(request.url,{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({accessToken:session.access_token,refreshToken:session.refresh_token,loginBoard:portalOf(flow.data.next||'/')})}));
    const data = await result.json();
    if (!result.ok) return fail(data.error || 'Sign-in failed.',result.status);
    const next = safeReturnPath(flow.data.next,data.redirectTo || '/');
    const redirectTo = data.mfaRequired ? '/admin/mfa/verify?next='+encodeURIComponent(next) : next;
    return NextResponse.json({redirectTo},{headers:{'Cache-Control':'no-store'}});
  } catch { return fail('We could not complete Google sign-in. Please try again.',503); }
}
