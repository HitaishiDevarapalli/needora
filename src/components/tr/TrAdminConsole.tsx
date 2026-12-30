'use client';

import AdminJobs from '@/components/admin/AdminJobs';
import AdminSubcategories from '@/components/admin/AdminSubcategories';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import AuthForm from '@/components/auth/AuthForm';
import AdminShell, { type WaitingCounts } from '@/components/admin/AdminShell';
import AdminHome from '@/components/admin/AdminHome';
import AdminSection from '@/components/admin/AdminSections';
import AdminRecords, { type Ask, type Resource } from '@/components/admin/AdminRecords';
import CampaignReview from '@/components/admin/CampaignReview';
import GoldPrice from '@/components/admin/GoldPrice';
import HomePageEditor from '@/components/admin/HomePageEditor';
import { Button, Dialog, type RunAction } from '@/components/admin/kit';
import { adminPage, canOpenPage } from '@/lib/admin/nav';
import type { AdminRoleKey } from '@/lib/admin/rbac';
import type { AdminModuleSlug } from '@/lib/adminModules';

type Admin = { userId: string; name: string; email: string; role: AdminRoleKey };
type Question = Parameters<Ask>[0] & { answer: (yes: boolean) => void };

const RECORDS: Record<string, [Resource, string?]> = {
  'product-categories': ['categories', 'product'], 'shop-categories': ['categories', 'shop'], 'service-categories': ['categories', 'service'],
  offers: ['offers'], services: ['services'], reviews: ['reviews'], bookings: ['bookings'], payments: ['payments'], subscriptions: ['subscriptions'],
};

export default function TrAdminConsole({ activeSlug = 'dashboard' }: { activeSlug?: AdminModuleSlug }) {
  const pathname = usePathname();
  const page = adminPage(pathname?.split('/')[2] || (pathname === '/admin' ? 'dashboard' : activeSlug));
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [checking, setChecking] = useState(true);
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [toast, setToast] = useState<{ text: string; bad: boolean } | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);
  const loadingNow = useRef(false);

  const say = useCallback((text: string, bad = false) => setToast({ text, bad }), []);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), toast.bad ? 9000 : 4500);
    return () => clearTimeout(timer);
  }, [toast]);
  const ask: Ask = useCallback((wanted) => new Promise((answer) => setQuestion({ ...wanted, answer })), []);
  const reply = (yes: boolean) => { question?.answer(yes); setQuestion(null); };

  /** Who is signed in. Also renews a session that has run out, when it can be. */
  const identify = useCallback(async () => {
    const response = await fetch('/api/admin/auth', { cache: 'no-store' });
    const body = await response.json().catch(() => null);
    if (body?.mfaRequired && body.redirectTo) { window.location.assign(`${body.redirectTo}?next=${encodeURIComponent(window.location.pathname)}`); return null; }
    if (!response.ok) throw new Error(body?.error || 'We couldn’t check your sign-in.');
    return (body?.authenticated ? body.session : null) as Admin | null;
  }, []);
  useEffect(() => {
    identify().then(setAdmin).catch((problem) => setError(problem.message)).finally(() => setChecking(false));
  }, [identify]);

  const signedIn = Boolean(admin);
  const load = useCallback(async () => {
    if (loadingNow.current) return;
    loadingNow.current = true;
    setRefreshing(true);
    try {
      let response = await fetch('/api/admin/dashboard', { cache: 'no-store' });
      if (response.status === 401) {
        const again = await identify();
        setAdmin(again);
        if (!again) return;
        response = await fetch('/api/admin/dashboard', { cache: 'no-store' });
      }
      const body = await response.json().catch(() => null);
      if (!response.ok) throw new Error(body?.error);
      setData(body);
      setUpdatedAt(new Date());
      setError('');
    } catch (problem) {
      setError((problem instanceof Error && !(problem instanceof TypeError) && problem.message) || 'We couldn’t load the records. Check your connection and try again.');
    } finally {
      loadingNow.current = false;
      setRefreshing(false);
    }
  }, [identify]);
  useEffect(() => {
    if (!signedIn) return;
    void load();
    const visible = () => { if (document.visibilityState === 'visible') void load(); };
    const timer = setInterval(visible, 60_000);
    window.addEventListener('focus', visible);
    return () => { clearInterval(timer); window.removeEventListener('focus', visible); };
  }, [signedIn, load]);

  const run: RunAction = useCallback(async (action, targetId, payload, confirm) => {
    if (confirm && !(await ask(confirm))) return false;
    const response = await fetch('/api/admin/actions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, targetId, payload }) }).catch(() => null);
    const body = await response?.json().catch(() => null);
    if (!response?.ok) {
      say(response?.status === 401 ? 'You’ve been signed out. Refresh the page and sign in again.' : body?.error || 'We couldn’t save that. Check your connection and try again.', true);
      return false;
    }
    say(body?.message || 'Saved.');
    // A refresh already on its way may hold the old values, so wait for it first.
    while (loadingNow.current) await new Promise((done) => setTimeout(done, 100));
    await load();
    return true;
  }, [ask, say, load]);

  const open = useCallback((slug: AdminModuleSlug) => {
    window.history.pushState(null, '', slug === 'dashboard' ? '/admin' : `/admin/${slug}`);
    window.scrollTo(0, 0);
  }, []);
  const signOut = async () => {
    const response = await fetch('/api/admin/auth', { method: 'DELETE' }).catch(() => null);
    if (response?.ok) { setAdmin(null); setData(null); } else say('We couldn’t sign you out. Try again.', true);
  };

  const waiting: WaitingCounts = useMemo(() => {
    const count = (rows: any[] | undefined, match: (row: any) => boolean) => rows?.filter(match).length || 0;
    const review = (row: any) => (row.reviewStatus || 'pending') === 'pending';
    return {
      shops: count(data?.retailerApplications, review), services: count(data?.serviceApplications, review), kyc: count(data?.kycQueue, review),
      reels: count(data?.reels, (row) => ['pending', 'flagged'].includes(row.publicationStatus)), orders: count(data?.orders, (row) => row.status === 'placed'),
      reports: count(data?.reports, (row) => row.status === 'pending'), tickets: count(data?.supportTickets, (row) => row.status === 'open'),
    };
  }, [data]);

  if (checking) return <div role="status" className="grid min-h-dvh place-items-center bg-[#F5F8F6] text-sm font-semibold text-[#0A3B39]">Opening the admin portal…</div>;
  if (!admin) return <AuthForm adminOnly onAuthenticated={(session) => { setAdmin(session); setError(''); }} />;

  const records = RECORDS[page.module];
  const loading = !data && !error;
  // Visit counts only feed one panel on the dashboard, which says so itself.
  const missing: string[] = (data?.unavailable || []).filter((name: string) => name !== 'website_visit_events');
  return (
    <AdminShell
      page={page} admin={admin} waiting={waiting} unread={(data?.notifications || []).filter((row: any) => row.mine && !row.isRead).length}
      updatedAt={updatedAt} refreshing={refreshing} onRefresh={() => void load()} onOpen={open} onSignOut={() => void signOut()}
    >
      {error && (
        <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F3B8B8] bg-[#FEF3F2] px-5 py-4 text-sm font-semibold text-[#912018]">
          {error}<Button busy={refreshing} onClick={() => void load()}>Try again</Button>
        </div>
      )}
      {missing.length > 0 && !error && (
        <p role="status" className="mb-5 rounded-xl border border-[#F2DDA8] bg-[#FFF6E0] px-5 py-3 text-sm text-[#5C3D00]">Some records couldn’t be loaded: {missing.map((name) => name.replace(/_/g, ' ')).join(', ')}. Everything else is up to date.</p>
      )}
      {!canOpenPage(admin.role, page) ? (
        <p className="rounded-xl border border-[#DAE5E1] bg-white px-5 py-10 text-center text-sm text-[#2C4643]">Your admin role doesn’t include this page. A super admin can change your role.</p>
      ) : page.slug === 'dashboard' ? <AdminHome data={data} loading={loading} role={admin.role} waiting={waiting} onOpen={open} />
        : page.slug === 'cms' ? <HomePageEditor ask={ask} say={say} />
          : page.slug === 'banners' ? <><AdminRecords resource="banners" data={data} ask={ask} say={say} /><CampaignReview ask={ask} say={say} /></>
            : page.slug === 'jobs' ? <AdminJobs ask={ask} say={say} />
            : page.slug === 'subscriptions' ? <><GoldPrice say={say} /><AdminRecords resource="subscriptions" data={data} ask={ask} say={say} /></>
            : page.slug === 'subcategories' ? <AdminSubcategories data={data} ask={ask} say={say} />
            : records ? <AdminRecords key={page.slug} resource={records[0]} type={records[1]} data={data} ask={ask} say={say} />
              : <AdminSection key={page.slug} module={page.module} data={data} loading={loading} admin={admin} run={run} refresh={load} />}

      {question && (
        <Dialog
          title={question.title} onClose={() => reply(false)}
          footer={<><Button onClick={() => reply(false)}>Go back</Button><Button tone={question.destructive ? 'dangerSolid' : 'primary'} onClick={() => reply(true)}>{question.confirmLabel || 'Continue'}</Button></>}
        >
          <p className="leading-relaxed text-[#2C4643]">{question.description}</p>
        </Dialog>
      )}
      <Toast toast={toast} />
    </AdminShell>
  );
}

/** Shown in the browser's top layer, so an open dialog can't cover it. */
function Toast({ toast }: { toast: { text: string; bad: boolean } | null }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = ref.current;
    if (!box?.showPopover) return;
    if (box.matches(':popover-open')) box.hidePopover();
    if (toast) box.showPopover();
  }, [toast]);
  return (
    <div ref={ref} popover="manual" role={toast?.bad ? 'alert' : 'status'} className={`inset-auto bottom-5 left-1/2 m-0 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-xl px-5 py-3.5 text-sm font-semibold text-white shadow-[0_18px_44px_-16px_rgba(6,43,42,0.6)] ${toast?.bad ? 'bg-[#B42318]' : 'bg-[#0A3B39]'}`}>
      {toast?.text}
    </div>
  );
}
