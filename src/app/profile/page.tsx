'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import GoldBadge from '@/components/GoldBadge';
import { Award, CalendarCheck, Camera, ChevronRight, MessageSquare, ShoppingBag, Store, Wrench } from 'lucide-react';
import AccountShell, { AccountMenu, Nothing, StatusTag, Trouble, accountButton, accountButtonLight } from '@/components/app/AccountShell';
import { getTrSession } from '@/lib/trClientStore';

interface Person { name: string; photo: string; contact: string; signedIn: boolean; shop: boolean; service: boolean }
interface Happening { id: string; href: string; icon: typeof Store; title: string; detail: string; status: string; at: number }
interface Activity { orders: number; bookings: number; enquiries: number; recent: Happening[]; missed: boolean }

const read = (url: string) => fetch(url, { cache: 'no-store' }).then((response) => (response.ok ? response.json() : null)).catch(() => null);
const when = (value: string) => {
  const time = new Date(value);
  return Number.isNaN(time.getTime()) ? value : time.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};
const order = (value: string) => new Date(value).getTime() || 0;

async function loadPerson(): Promise<Person> {
  const [session, details] = await Promise.all([read('/api/auth/session'), read('/api/auth/profile')]);
  const kept = getTrSession();
  const has = (status?: string) => Boolean(status && status !== 'none');
  const mobile = details?.profile?.mobile_number || (kept?.mobile ? `+91 ${kept.mobile}` : '');
  return {
    name: details?.profile?.full_name || kept?.fullName || '',
    photo: details?.profile?.avatar_url || '',
    contact: [mobile, details?.profile?.email].filter(Boolean).join(' · '),
    signedIn: Boolean(session?.authenticated || details?.profile || kept),
    shop: has(session?.session?.retailerStatus),
    service: has(session?.session?.serviceStatus),
  };
}

async function loadActivity(): Promise<Activity> {
  const [orders, bookings, enquiries] = await Promise.all([read('/api/orders'), read('/api/appointments'), read('/api/enquiries')]);
  const orderRows: any[] = orders?.orders || [];
  const bookingRows: any[] = bookings?.appointments || [];
  const enquiryRows: any[] = Array.isArray(enquiries?.data) ? enquiries.data : [];
  const recent: Happening[] = [
    ...orderRows.map((row) => ({ id: `o${row.id}`, href: `/orders/${row.orderNumber}`, icon: ShoppingBag, title: (row.items || []).map((item: any) => item.title).join(', ') || row.orderNumber, detail: `Order · ₹${Number(row.totalInr).toLocaleString('en-IN')} · ${when(row.createdAt)}`, status: row.orderStatus, at: order(row.createdAt) })),
    ...bookingRows.map((row) => ({ id: `b${row.id}`, href: '/appointments', icon: CalendarCheck, title: row.serviceName, detail: `Booking · ${row.providerName} · ${when(row.date)}`, status: row.status, at: order(row.date) })),
    ...enquiryRows.map((row) => ({ id: `e${row.id}`, href: '/enquiries', icon: MessageSquare, title: row.businessName, detail: `Enquiry · ${when(row.date)}`, status: row.status, at: order(row.date) })),
  ];
  return {
    orders: orderRows.length, bookings: bookingRows.length, enquiries: enquiryRows.length,
    recent: recent.sort((a, b) => b.at - a.at).slice(0, 6),
    missed: !orders || !bookings || !enquiries,
  };
}

export default function CustomerDashboard() {
  const [person, setPerson] = useState<Person | null>(null);
  const [gold, setGold] = useState<{ any: boolean; ready: boolean }>({ any: false, ready: false });
  const [activity, setActivity] = useState<Activity | null>(null);

  useEffect(() => {
    let live = true;
    void loadPerson().then((value) => live && setPerson(value));
    void read('/api/business/gold').then((body) => {
      const mine: { given: boolean; until: string | null }[] = body?.businesses || [];
      if (live && mine.length) setGold({ any: mine.some((row) => row.given || row.until), ready: true });
    });
    void loadActivity().then((value) => live && setActivity(value));
    return () => { live = false; };
  }, []);

  const totals = [
    { href: '/orders', label: 'Orders', value: activity?.orders },
    { href: '/appointments', label: 'Bookings', value: activity?.bookings },
    { href: '/enquiries', label: 'Enquiries', value: activity?.enquiries },
  ];

  return (
    <AccountShell
      back={null}
      title={<>{person?.name ? `Hello, ${person.name.split(' ')[0]}` : 'Your account'}{gold.any && <GoldBadge className="ml-2" />}</>}
      subtitle={person?.contact || (person && !person.signedIn ? 'Sign in to see your orders, bookings and enquiries.' : undefined)}
      action={person && !person.signedIn ? <Link href="/login?next=/profile" className={accountButton}>Sign in</Link> : person ? (
        <Link href="/profile/edit" aria-label={person.photo ? 'Change your photo' : 'Add your photo'} className="grid h-16 w-16 place-items-center overflow-hidden rounded-full border border-[#CFDDD8] bg-[#E3F1EC] text-[#0B7268] hover:border-[#0B7268]">
          {person.photo ? <img src={person.photo} alt="" className="h-full w-full object-cover" /> : <Camera className="h-6 w-6" aria-hidden="true" />}
        </Link>
      ) : undefined}
    >
      {person && (person.shop || person.service) && (
        <div className="mb-6 flex flex-wrap gap-3">
          <Link href="/business" className={accountButtonLight}><Store className="h-5 w-5 text-[#0B7268]" /> Business dashboard</Link>
          {gold.ready && <Link href="/business?tab=gold" className={accountButtonLight}><Award className="h-5 w-5 text-[#0B7268]" /> {gold.any ? 'Your gold badge' : 'Get the gold badge'}</Link>}
        </div>
      )}

      <dl className="grid grid-cols-3 divide-x divide-[#DAE5E1] rounded-2xl border border-[#DAE5E1]">
        {totals.map(({ href, label, value }) => (
          <Link key={href} href={href} className="flex flex-col-reverse px-4 py-4 hover:text-[#0B7268] sm:px-6 sm:py-5">
            <dt className="text-[15px] text-[#546C68]">{label}</dt>
            <dd className="text-2xl font-bold tabular-nums sm:text-3xl">{value ?? '–'}</dd>
          </Link>
        ))}
      </dl>

      <section className="mt-9" aria-labelledby="recent-title">
        <h2 id="recent-title" className="mb-2 text-lg font-bold">Recent activity</h2>
        {activity?.missed && person?.signedIn && <Trouble>Some of your activity didn’t load. Refresh the page to try again.</Trouble>}
        {!activity ? <p role="status" className="py-6 text-[#546C68]">Loading…</p> : activity.recent.length ? (
          <ul className="divide-y divide-[#E6EEEB] border-y border-[#E6EEEB]">
            {activity.recent.map(({ id, href, icon: Icon, title, detail, status }) => (
              <li key={id}>
                <Link href={href} className="flex min-h-[72px] items-center gap-4 py-3 hover:text-[#0B7268]">
                  <Icon className="h-[22px] w-[22px] shrink-0 text-[#0B7268]" strokeWidth={1.7} aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{title}</span>
                    <span className="block truncate text-[15px] text-[#546C68]">{detail}</span>
                  </span>
                  <StatusTag status={status} />
                  <ChevronRight className="hidden h-5 w-5 shrink-0 text-[#546C68] sm:block" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <Nothing title="Nothing here yet" text="Your orders, service bookings and enquiries will show up here." href="/services" action="Find a service" />
        )}
      </section>

      <div className="mt-4 lg:hidden"><AccountMenu /></div>
    </AccountShell>
  );
}
