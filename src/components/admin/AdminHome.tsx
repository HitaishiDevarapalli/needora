'use client';

import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { Panel, Status, money, moment, plural } from '@/components/admin/kit';
import { ADMIN_NAV } from '@/lib/admin/nav';
import { canAccessModule, type AdminModuleId, type AdminRoleKey } from '@/lib/admin/rbac';
import type { AdminModuleSlug } from '@/lib/adminModules';
import type { WaitingCounts } from '@/components/admin/AdminShell';

const DAY = 24 * 60 * 60 * 1000;
const TASKS: Record<keyof WaitingCounts, { one: string; many: string; action: string }> = {
  orders: { one: 'order not accepted by its shop', many: 'orders not accepted by their shops', action: 'See orders' },
  shops: { one: 'shop wants to join', many: 'shops want to join', action: 'Review shops' },
  services: { one: 'service partner wants to join', many: 'service partners want to join', action: 'Review partners' },
  kyc: { one: 'KYC document to check', many: 'KYC documents to check', action: 'Check documents' },
  reels: { one: 'reel to approve', many: 'reels to approve', action: 'Watch reels' },
  reports: { one: 'report to look into', many: 'reports to look into', action: 'Open reports' },
  tickets: { one: 'support ticket open', many: 'support tickets open', action: 'Open tickets' },
};

function waited(since?: string) {
  if (!since) return '';
  const days = Math.floor((Date.now() - new Date(since).getTime()) / DAY);
  return days < 1 ? 'Since today' : `Oldest has waited ${plural(days, 'day')}`;
}

function Visits({ daily }: { daily: { date: string; visitors: number; views: number }[] }) {
  const [over, setOver] = useState<number | null>(null);
  const [today] = useState(() => Date.now());
  const days = useMemo(() => {
    const byDate = new Map(daily.map((entry) => [entry.date, entry]));
    return Array.from({ length: 14 }, (_, index) => {
      const date = new Date(today - (13 - index) * DAY).toISOString().slice(0, 10);
      return byDate.get(date) || { date, visitors: 0, views: 0 };
    });
  }, [daily, today]);
  const most = Math.max(...days.map((entry) => entry.visitors));
  const name = (date: string, long = false) => new Date(`${date}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC', ...(long ? { weekday: 'long' } : {}) });
  if (!most) return <p className="px-5 pb-10 pt-6 text-center text-sm text-[#546C68]">No visits counted in the last 14 days. Only people who allow anonymous counting are included.</p>;
  const shown = over === null ? null : days[over];
  return (
    <div className="px-5 pb-5">
      <p aria-live="polite" className="mb-3 min-h-5 text-sm text-[#546C68]">
        {shown ? <><strong className="text-[#0C2422]">{plural(shown.visitors, 'visitor')}</strong>, {plural(shown.views, 'page')} on {name(shown.date, true)}</> : <><strong className="text-[#0C2422]">{plural(days.reduce((sum, entry) => sum + entry.visitors, 0), 'daily visit')}</strong> in 14 days</>}
      </p>
      <div className="relative" onMouseLeave={() => setOver(null)}>
        <span aria-hidden className="absolute -top-2 right-0 bg-white pl-1 text-xs tabular-nums text-[#546C68]">{most}</span>
        <div aria-hidden className="absolute inset-x-0 top-0 border-t border-[#E3EDE9]" />
        <div className="flex h-36 items-end border-b border-[#BFD0CB]" role="img" aria-label={`Visitors each day for 14 days. Highest ${most}. The table below has every figure.`}>
          {days.map((entry, index) => (
            <span key={entry.date} onMouseEnter={() => setOver(index)} onClick={() => setOver(index)} className="flex h-full flex-1 items-end justify-center px-[1px]">
              <span className={`w-full max-w-5 rounded-t transition-colors ${over === index ? 'bg-[#062B2A]' : 'bg-[#0B7268]'}`} style={{ height: entry.visitors ? `max(4px, ${(entry.visitors / most) * 100}%)` : 0 }} />
            </span>
          ))}
        </div>
        <div aria-hidden className="mt-1.5 flex justify-between text-xs text-[#546C68]"><span>{name(days[0].date)}</span><span>{name(days[6].date)}</span><span>Today</span></div>
      </div>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer font-semibold text-[#0B7268]">Show as a table</summary>
        <table className="mt-2 w-full tabular-nums">
          <thead><tr className="text-left text-[#546C68]"><th className="py-1 font-medium">Day</th><th className="font-medium">Visitors</th><th className="font-medium">Pages</th></tr></thead>
          <tbody>{days.map((entry) => <tr key={entry.date} className="border-t border-[#E9F0ED]"><td className="py-1">{name(entry.date)}</td><td>{entry.visitors}</td><td>{entry.views}</td></tr>)}</tbody>
        </table>
      </details>
    </div>
  );
}

export default function AdminHome({ data, loading, role, waiting, onOpen }: {
  data: any; loading: boolean; role: AdminRoleKey; waiting: WaitingCounts; onOpen: (slug: AdminModuleSlug) => void;
}) {
  const allowed = (module: AdminModuleId) => canAccessModule(role, module);
  const oldest = (rows: any[] = [], match: (row: any) => boolean) => rows.filter(match).map((row) => row.createdAt).sort()[0];
  const since: Partial<Record<keyof WaitingCounts, string>> = {
    orders: oldest(data?.orders, (row) => row.status === 'placed'),
    shops: oldest(data?.retailerApplications, (row) => row.reviewStatus === 'pending'),
    services: oldest(data?.serviceApplications, (row) => row.reviewStatus === 'pending'),
    reels: oldest(data?.reels, (row) => row.publicationStatus === 'pending'),
    reports: oldest(data?.reports, (row) => row.status === 'pending'),
    tickets: oldest(data?.supportTickets, (row) => row.status === 'open'),
  };
  const pages = ADMIN_NAV.flatMap((section) => section.pages);
  // KYC documents belong to the applications above them, so they are not counted twice here.
  const tasks = (Object.keys(TASKS) as (keyof WaitingCounts)[])
    .map((key) => ({ key, count: waiting[key], page: pages.find((page) => page.waiting === key)! }))
    .filter((task) => task.count > 0 && allowed(task.page.module) && !(task.key === 'kyc' && allowed('retailer-applications')));
  const total = tasks.reduce((sum, task) => sum + task.count, 0);
  const recent = (rows: any[] = []) => rows.filter((row) => Date.now() - new Date(row.createdAt).getTime() < 7 * DAY).length;
  const figures = ([
    ['Customers', 'customers', 'customers', data?.kpis?.totalCustomers, recent(data?.customers)],
    ['Shops', 'merchants', 'retailers', data?.kpis?.totalRetailers, recent(data?.retailers)],
    ['Service partners', 'service-partners', 'providers', data?.kpis?.totalServiceProviders, recent(data?.providers)],
    ['Products', 'product-moderation', 'products', data?.kpis?.totalProducts, recent(data?.products)],
  ] as [string, AdminModuleSlug, AdminModuleId, number | undefined, number][]).filter((figure) => allowed(figure[2]));

  // One business that sells products and takes bookings is two records, but one change.
  const shopGroups = new Set((allowed('retailers') ? data?.retailers || [] : []).map((row: any) => row.groupId));
  const serviceGroups = new Set((data?.providers || []).map((row: any) => row.groupId));
  // Newest first, whether a partner added the listing or changed it.
  const changes = ([
    ...(allowed('products') ? data?.products || [] : []).map((row: any) => ({ id: row.id, at: row.updatedAt || row.createdAt, isNew: row.updatedAt === row.createdAt, name: row.name, by: row.retailerName, slug: 'product-moderation', out: row.availabilityStatus === 'out_of_stock' })),
    ...(allowed('services') ? data?.services || [] : []).map((row: any) => ({ id: row.id, at: row.updatedAt || row.createdAt, isNew: row.updatedAt === row.createdAt, name: row.name, by: row.providerName, slug: 'service-moderation' })),
    ...(allowed('retailers') ? data?.retailers || [] : []).map((row: any) => ({ id: row.id, at: row.updatedAt || row.createdAt, isNew: row.updatedAt === row.createdAt, name: row.businessName, by: serviceGroups.has(row.groupId) ? 'Business details: products and services' : 'Business details: products', slug: 'merchants' })),
    ...(allowed('providers') ? data?.providers || [] : []).filter((row: any) => !shopGroups.has(row.groupId)).map((row: any) => ({ id: row.id, at: row.updatedAt || row.createdAt, isNew: row.updatedAt === row.createdAt, name: row.providerName, by: 'Business details: services', slug: 'service-partners' })),
  ] as { id: string; at: string; isNew: boolean; name: string; by?: string; slug: AdminModuleSlug; out?: boolean }[])
    .filter((row) => row.at).sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()).slice(0, 8);

  if (loading) {
    return (
      <div role="status" aria-label="Loading" className="animate-pulse space-y-5">
        <div className="h-44 rounded-xl bg-[#E3EDE9]" /><div className="h-28 rounded-xl bg-[#EDF3F1]" /><div className="h-64 rounded-xl bg-[#EDF3F1]" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <section className="overflow-hidden rounded-xl border border-[#DAE5E1] bg-white">
        <header className="px-5 pb-4 pt-5 sm:px-6 sm:pt-6">
          <p className="text-sm text-[#546C68]">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#0A3B39] sm:text-3xl">{total ? `${plural(total, 'thing')} ${total === 1 ? 'needs' : 'need'} you` : 'Nothing is waiting'}</h2>
        </header>
        {tasks.length ? (
          <ul className="border-t border-[#DAE5E1]">
            {tasks.map(({ key, count, page }) => (
              <li key={key} className="border-b border-[#E9F0ED] last:border-0">
                <button type="button" onClick={() => onOpen(page.slug)} className="group flex min-h-16 w-full items-center gap-4 px-5 py-3 text-left transition-colors hover:bg-[#F5F8F6] sm:px-6">
                  <span className="grid h-10 min-w-10 place-items-center rounded-lg bg-[#FFB627] px-2 text-lg font-bold tabular-nums text-[#062B2A]">{count}</span>
                  <span className="min-w-0 flex-1"><span className="block font-semibold text-[#0C2422]">{count === 1 ? TASKS[key].one : TASKS[key].many}</span><span className="block text-sm text-[#546C68]">{waited(since[key])}</span></span>
                  <span className="hidden items-center gap-1.5 text-sm font-semibold text-[#0B7268] sm:flex">{TASKS[key].action} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" /></span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="flex items-center gap-2 border-t border-[#DAE5E1] px-5 py-5 text-sm text-[#2C4643] sm:px-6"><CheckCircle2 className="h-5 w-5 shrink-0 text-[#0E8A6B]" /> New applications, orders, reels, reports and tickets will show up here.</p>
        )}
      </section>

      {figures.length > 0 && (
        <section aria-label="Totals" className="grid grid-cols-2 overflow-hidden rounded-xl border border-[#DAE5E1] bg-[#DAE5E1] [gap:1px] lg:grid-cols-4">
          {figures.map(([label, slug, , value, fresh]) => (
            <button key={slug} type="button" onClick={() => onOpen(slug)} className="bg-white px-5 py-4 text-left transition-colors hover:bg-[#F5F8F6]">
              <span className="block text-sm text-[#546C68]">{label}</span>
              <span className="mt-1 block text-3xl font-bold tracking-tight text-[#0C2422]">{value === undefined ? 'None' : Number(value).toLocaleString('en-IN')}</span>
              <span className="mt-1 block text-sm text-[#546C68]">{fresh ? `${fresh.toLocaleString('en-IN')} new this week` : 'None new this week'}</span>
            </button>
          ))}
        </section>
      )}

      <div className="grid gap-5 xl:grid-cols-2">
        {data?.visitorAnalytics && (
          <Panel title="Website visitors">
            {data.unavailable?.includes('website_visit_events')
              ? <p className="px-5 pb-10 pt-6 text-center text-sm text-[#546C68]">Visit counts aren’t available right now.</p>
              : <Visits daily={data.visitorAnalytics.daily || []} />}
          </Panel>
        )}
        {changes.length > 0 && (
          <Panel title="Latest changes from shops and services">
            <ul className="pb-2">
              {changes.map((row) => (
                <li key={row.id} className="border-t border-[#E9F0ED]">
                  <button type="button" onClick={() => onOpen(row.slug)} className="flex w-full items-center justify-between gap-4 px-5 py-3 text-left transition-colors hover:bg-[#F5F8F6]">
                    <span className="min-w-0"><span className="block truncate font-semibold text-[#0C2422]">{row.name}</span><span className="block truncate text-sm text-[#546C68]">{row.by}</span></span>
                    <span className="shrink-0 text-right text-sm text-[#546C68]"><span className="block">{row.isNew ? 'Added' : 'Changed'} {moment(row.at)}</span>{row.out && <Status value="out_of_stock" />}</span>
                  </button>
                </li>
              ))}
            </ul>
          </Panel>
        )}
        {allowed('orders') && (
          <Panel title="Latest orders" action={<button type="button" onClick={() => onOpen('orders')} className="text-sm font-semibold text-[#0B7268] hover:underline">All orders</button>}>
            {data?.orders?.length ? (
              <ul className="pb-2">
                {data.orders.slice(0, 6).map((order: any) => (
                  <li key={order.id} className="flex items-center justify-between gap-4 border-t border-[#E9F0ED] px-5 py-3">
                    <span className="min-w-0"><span className="block truncate font-semibold text-[#0C2422]">{order.shopName || 'Shop removed'}</span><span className="block truncate text-sm text-[#546C68]">{order.customerName || 'Customer'}, {moment(order.createdAt)}</span></span>
                    <span className="shrink-0 text-right"><span className="block font-semibold tabular-nums">{money(order.totalAmount)}</span><Status value={order.status} /></span>
                  </li>
                ))}
              </ul>
            ) : <p className="px-5 pb-10 pt-6 text-center text-sm text-[#546C68]">No orders yet.</p>}
          </Panel>
        )}
      </div>
    </div>
  );
}
