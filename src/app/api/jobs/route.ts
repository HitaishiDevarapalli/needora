import { ownHalf } from '@/lib/supabase/ownBusiness';
import { after, NextResponse } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { getServerAdminSession } from '@/lib/admin/session';
import { canAccessModule } from '@/lib/admin/rbac';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { cleanSlug } from '@/lib/urls';
import { deliverPushes } from '@/lib/push';
import { currentPortal } from '@/lib/supabase/session';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { publicAssetUrl } from '@/lib/supabase/catalog';
import { directionsTo } from '@/lib/maps/link';
import { loadGold } from '@/lib/supabase/goldBadge';
import type { Job } from '@/lib/jobs';

export const dynamic = 'force-dynamic';
type Row = Record<string, any>;
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
const reply = (body: unknown) => NextResponse.json(body, { headers: { 'Cache-Control': 'private, no-store' } });
/** The tables arrive with 20261230040000_jobs.sql. Until then there are simply no jobs. */
const missing = (error: { code?: string } | null) => Boolean(error && ['42P01', 'PGRST205', 'PGRST200'].includes(error.code || ''));
const NOT_READY = 'Jobs aren’t switched on yet. The Needora admin needs to run the latest SQL file in Supabase.';

/** Adds the business to each job, and leaves out jobs of businesses that are not live. */
async function withBusiness(database: SupabaseClient, rows: Row[], onlyLive: boolean): Promise<(Job & { row: Row })[]> {
  const ids = (key: string) => [...new Set(rows.map((row) => row[key]).filter(Boolean))];
  const [shops, providers, gold] = await Promise.all([
    database.from('retailer_profiles').select('id,slug,business_name,city,is_active,kyc_status,address_line,pincode,latitude,longitude,logo_url,cover_image_url,photo_urls').in('id', ids('retailer_id')),
    database.from('service_provider_profiles').select('id,slug,provider_name,city,is_active,approval_status,workshop_address,locality,latitude,longitude,cover_image_url,photo_urls').in('id', ids('provider_id')),
    loadGold(database),
  ]);
  if (shops.error || providers.error) throw shops.error || providers.error;
  return rows.flatMap((row) => {
    const shop = shops.data.find((item) => item.id === row.retailer_id);
    const provider = providers.data.find((item) => item.id === row.provider_id);
    const live = shop ? shop.is_active && shop.kyc_status === 'approved' : provider?.is_active && provider.approval_status === 'active';
    const owner = shop || provider;
    if (!owner || (onlyLive && !live)) return [];
    return [{
      row, id: row.id, title: row.title, description: row.description, type: row.job_type, payMin: row.pay_min, payMax: row.pay_max, payPer: row.pay_per,
      openings: row.openings, status: row.status, createdAt: row.created_at, kind: shop ? 'shop' as const : 'service' as const,
      business: shop?.business_name || provider?.provider_name || '', city: owner.city || '', href: `/shops/${cleanSlug(owner.slug || owner.id)}`, gold: gold.get(owner.id) || false,
      address: [shop ? shop.address_line : provider?.workshop_address || provider?.locality, owner.city, shop?.pincode].filter(Boolean).join(', '),
      image: publicAssetUrl('product-images', owner.cover_image_url || owner.photo_urls?.[0] || shop?.logo_url) || null,
      directions: directionsTo(owner.latitude, owner.longitude, `${shop?.business_name || provider?.provider_name}, ${owner.city || ''}`),
    }];
  });
}
const plain = ({ row, ...job }: Job & { row: Row }): Job => { void row; return job; };

/** The approved business of whoever is signed in to this dashboard. */
async function ownBusiness(database: SupabaseClient) {
  const portal = await currentPortal();
  const session = await getServerUnifiedSession();
  if (!session || (portal !== 'retailer' && portal !== 'service')) return null;
  const shop = portal === 'retailer';
  const { data } = await ownHalf(database, shop ? 'products' : 'services', session.userId);
  const live = data?.is_active && (shop ? data.kyc_status === 'approved' : data.approval_status === 'active');
  return data ? { id: String(data.id), column: shop ? 'retailer_id' : 'provider_id', live: Boolean(live) } : null;
}

export async function GET(request: Request) {
  const view = new URL(request.url).searchParams.get('view');
  const database = getSupabaseServiceClient();
  if (!database) return reply({ jobs: [] });
  try {
    if (view === 'admin') {
      const admin = await getServerAdminSession();
      if (!admin) return fail('Admin sign-in required.', 401);
      if (!canAccessModule(admin.role, 'services')) return fail('Your admin role doesn’t include jobs.', 403);
      const { data, error } = await database.from('jobs').select('*, applications:job_applications(count)').order('created_at', { ascending: false }).limit(1000);
      if (missing(error)) return reply({ jobs: [], notice: NOT_READY });
      if (error) throw error;
      return reply({ jobs: (await withBusiness(database, data, false)).map((job) => ({ ...plain(job), applicants: job.row.applications?.[0]?.count || 0 })) });
    }
    if (view === 'mine') {
      const own = await ownBusiness(database);
      if (!own) return fail('Sign in to your dashboard again.', 401);
      const { data, error } = await database.from('jobs').select('*, applications:job_applications(*)').eq(own.column, own.id).order('created_at', { ascending: false });
      if (missing(error)) return reply({ jobs: [], notice: NOT_READY });
      if (error) throw error;
      return reply({
        jobs: (await withBusiness(database, data, false)).map((job) => ({
          ...plain(job),
          applications: (job.row.applications as Row[]).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
            .map((row) => ({ id: row.id, name: row.full_name, phone: row.phone, note: row.note, status: row.status, createdAt: row.created_at })),
        })),
      });
    }
    if (view === 'applied') {
      const session = await getServerUnifiedSession();
      if (!session) return fail('Sign in to see your applications.', 401);
      const { data, error } = await database.from('job_applications').select('status,created_at,job:jobs(*)').eq('customer_id', session.userId).order('created_at', { ascending: false });
      if (missing(error)) return reply({ jobs: [] });
      if (error) throw error;
      const rows = (data as Row[]).filter((row) => row.job).map((row) => ({ ...row.job, applied: row.status, applied_at: row.created_at }));
      return reply({ jobs: (await withBusiness(database, rows, false)).map((job) => ({ ...plain(job), applied: job.row.applied, createdAt: job.row.applied_at })) });
    }
    const { data, error } = await database.from('jobs').select('*').eq('status', 'open').order('created_at', { ascending: false }).limit(300);
    if (missing(error)) return reply({ jobs: [] });
    if (error) throw error;
    return reply({ jobs: (await withBusiness(database, data, true)).map(plain) });
  } catch {
    return fail('We couldn’t load the jobs. Try again in a moment.', 503);
  }
}

const money = z.number().int().min(0).max(1_000_000).nullable();
const schema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('save'), id: z.string().uuid().optional(), title: z.string().trim().min(3, 'Write the job, such as “Shop assistant”.').max(80), description: z.string().trim().max(3000),
    type: z.enum(['full_time', 'part_time', 'temporary', 'internship']), payMin: money, payMax: money, payPer: z.enum(['month', 'day', 'hour']), openings: z.number().int().min(1).max(500),
  }).refine((job) => job.payMin === null || job.payMax === null || job.payMax >= job.payMin, 'The highest pay can’t be less than the lowest pay.'),
  z.object({ action: z.literal('status'), id: z.string().uuid(), status: z.enum(['open', 'closed']) }),
  z.object({ action: z.literal('applicant'), id: z.string().uuid(), status: z.enum(['new', 'contacted', 'hired', 'rejected']) }),
  z.object({ action: z.literal('apply'), id: z.string().uuid(), name: z.string().trim().min(2, 'Enter your name.').max(100), phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter a 10-digit mobile number.'), note: z.string().trim().max(1000) }),
  z.object({ action: z.literal('moderate'), id: z.string().uuid(), removed: z.boolean() }),
]);

export async function POST(request: Request) {
  after(deliverPushes);
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message || 'Check the form.', 400);
  const database = getSupabaseServiceClient();
  if (!database) return fail('Jobs aren’t available right now.', 503);
  const body = parsed.data;
  const now = new Date().toISOString();

  if (body.action === 'moderate') {
    const admin = await getServerAdminSession();
    if (!admin) return fail('Admin sign-in required.', 401);
    if (!canAccessModule(admin.role, 'services')) return fail('Your admin role doesn’t include jobs.', 403);
    const { data, error } = await database.from('jobs').update({ status: body.removed ? 'removed' : 'open', updated_at: now }).eq('id', body.id).select('id,title').maybeSingle();
    if (error || !data) return fail('We couldn’t change this job.', 400);
    const reviewer = await database.from('admin_users').select('id').eq('user_id', admin.userId).maybeSingle();
    if (reviewer.data) await database.from('admin_audit_logs').insert({ admin_id: reviewer.data.id, action_done: 'moderate_job', item_type: 'service', item_id: data.id, item_name: data.title, change_details: { removed: body.removed } });
    return reply({ ok: true });
  }

  if (body.action === 'apply') {
    const session = await getServerUnifiedSession();
    if (!session) return fail('Sign in to apply.', 401);
    const { data: row, error } = await database.from('jobs').select('*').eq('id', body.id).eq('status', 'open').maybeSingle();
    const [job] = row ? await withBusiness(database, [row], true).catch(() => []) : [];
    if (error || !job) return fail('This job has closed.', 404);
    const added = await database.from('job_applications').insert({ job_id: body.id, customer_id: session.userId, full_name: body.name, phone: body.phone, note: body.note });
    if (added.error) return added.error.code === '23505' ? fail('You already applied for this job.', 409) : fail('We couldn’t send your application. Try again.', 400);
    const owner = await database.from(row.retailer_id ? 'retailer_profiles' : 'service_provider_profiles').select('customer_id').eq('id', row.retailer_id || row.provider_id).maybeSingle();
    if (owner.data) await database.from('notifications').insert({ user_id: owner.data.customer_id, title: 'New job application', message: `${body.name} applied for ${row.title}.`, action_url: `/business?tab=jobs&business=${row.retailer_id || row.provider_id}` });
    return reply({ ok: true });
  }

  const own = await ownBusiness(database);
  if (!own) return fail('Sign in to your dashboard again.', 401);
  if (!own.live) return fail('You can post jobs once Needora has approved your business.', 403);

  if (body.action === 'applicant') {
    const { data: application } = await database.from('job_applications').select('id,customer_id,job:jobs(*)').eq('id', body.id).maybeSingle();
    const job = application?.job as Row | null | undefined;
    if (!application || job?.[own.column] !== own.id) return fail('This application isn’t yours.', 404);
    const { error } = await database.from('job_applications').update({ status: body.status }).eq('id', body.id);
    if (error) return fail('We couldn’t save that. Try again.', 400);
    if (body.status === 'hired' || body.status === 'rejected') {
      await database.from('notifications').insert({ user_id: application.customer_id, title: 'Your job application', message: body.status === 'hired' ? `Good news: you were selected for ${job!.title}.` : `You were not selected for ${job!.title} this time.`, action_url: '/profile/jobs' });
    }
    return reply({ ok: true });
  }

  const change = body.action === 'status' ? { status: body.status } : {
    title: body.title, description: body.description, job_type: body.type, pay_min: body.payMin, pay_max: body.payMax, pay_per: body.payPer, openings: body.openings,
  };
  // A job that Needora took down stays down.
  const { data, error } = body.id
    ? await database.from('jobs').update({ ...change, updated_at: now }).eq('id', body.id).eq(own.column, own.id).neq('status', 'removed').select('id').maybeSingle()
    : await database.from('jobs').insert({ ...change, [own.column]: own.id }).select('id').maybeSingle();
  if (missing(error)) return fail(NOT_READY, 503);
  if (error || !data) return fail('We couldn’t save this job. Try again.', 400);
  return reply({ ok: true, id: data.id });
}
