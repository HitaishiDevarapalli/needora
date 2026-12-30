'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import {
  Briefcase, CalendarCheck, Clapperboard, Download, Clock, FileSignature, LayoutDashboard, MapPin, MessageSquare, Package, ShieldCheck, ShoppingBag, Sparkles, Star, Store,
  ToggleRight, UserCog, Users, Wrench,
} from 'lucide-react';
import OwnerEnquiries from '@/components/OwnerEnquiries';
import OwnerJobs from '@/components/jobs/OwnerJobs';
import NeedoraLoader from '@/components/NeedoraLoader';
import OwnerProfile from '@/components/OwnerProfile';
import OwnerReels from '@/components/OwnerReels';
import PartnerAccessGate from '@/components/PartnerAccessGate';
import PartnerShell, { type PartnerSection } from '@/components/app/PartnerShell';
import StatRow, { type Stat } from '@/components/app/StatRow';
import DashboardBanner from '@/components/ui/DashboardBanner';
import { useBusinessNavigation } from '@/hooks/useBusinessNavigation';
import { performClientSignOut } from '@/lib/auth/clientSignOut';
import { openBusinessFromAddress, openBusinessId } from '@/lib/chooseBusiness';
import { ANDROID_APPS } from '@/lib/apps';
import { sameBusiness, type BusinessSummary, type Offers } from '@/lib/businessOffers';
import type { BusinessTab } from '@/lib/partner-navigation';
import BusinessSwitcher from './BusinessSwitcher';
import OfferSettings from './OfferSettings';
import ServiceSections from './ServiceSections';
import StorefrontEditor from './StorefrontEditor';
import ShopSections from './ShopSections';

/** Fetches one half's records, or explains why it could not. */
async function loadHalf(url: string) {
  const response = await fetch(url, { cache: 'no-store' });
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(body?.error || 'We couldn’t load your dashboard.');
  return body;
}

/** One dashboard for every business. It shows only what the business offers: products, services or both. */
export default function BusinessDashboard() {
  const { tab, setTab } = useBusinessNavigation();
  const [offers, setOffers] = useState<Offers | null>(null);
  const [businesses, setBusinesses] = useState<BusinessSummary[]>([]);
  const [openId, setOpenId] = useState('');
  const [shopData, setShopData] = useState<any>(null);
  const [serviceData, setServiceData] = useState<any>(null);
  const [problem, setProblem] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const load = useCallback(async () => {
    await openBusinessFromAddress();
    // All three are asked for together: waiting for one before the next made the dashboard slow to open.
    const shopHalf = loadHalf('/api/retailer/dashboard').catch((error: Error) => error);
    const serviceHalf = loadHalf('/api/service-partner/dashboard').catch((error: Error) => error);
    try {
      const response = await fetch('/api/business/offer', { cache: 'no-store' });
      if (response.status === 401) {
        window.location.assign('/login?next=' + encodeURIComponent(window.location.pathname + window.location.search));
        return;
      }
      const body = await response.json();
      if (!response.ok) throw new Error(body.error);
      const next = body.offers as Offers;
      // Signed in, but no business yet: choosing what to offer is the next step.
      if (next.products.state === 'none' && next.services.state === 'none') {
        window.location.replace('/sell');
        return;
      }
      const [shop, service] = await Promise.all([
        next.products.state === 'none' ? null : shopHalf,
        next.services.state === 'none' ? null : serviceHalf,
      ]);
      for (const half of [shop, service]) if (half instanceof Error) throw half;
      setShopData(shop);
      setServiceData(service);
      setOffers(next);
      setBusinesses(body.businesses || []);
      setOpenId(body.id || '');
      setProblem('');
    } catch (error) {
      setProblem(error instanceof Error && error.message ? error.message : 'We couldn’t load your dashboard. Check your connection and try again.');
    }
  }, []);
  useEffect(() => { void Promise.resolve().then(load); }, [load]);

  // Another tab may have opened a different business. This one follows, so nothing is saved in the wrong place.
  useEffect(() => {
    const check = () => {
      const chosen = openBusinessId();
      if (document.visibilityState === 'visible' && openId && chosen && chosen !== openId && businesses.some((business) => business.id === chosen)) window.location.assign('/business');
    };
    window.addEventListener('focus', check);
    document.addEventListener('visibilitychange', check);
    return () => { window.removeEventListener('focus', check); document.removeEventListener('visibilitychange', check); };
  }, [openId, businesses]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const signOut = async () => {
    setSigningOut(true);
    await performClientSignOut('/login?next=/business');
  };

  if (!offers) {
    return problem ? (
      <PartnerAccessGate message={problem} signingOut={signingOut} onSignOut={() => void signOut()} onRefresh={() => void load()} />
    ) : (
      <div className="premium-site grid min-h-dvh place-items-center bg-white"><NeedoraLoader text="Opening your dashboard…" /></div>
    );
  }

  const switcher = (align: 'left' | 'right') => <BusinessSwitcher businesses={businesses} current={openId} align={align} />;
  const { products, services } = offers;
  const sells = products.state === 'on';
  const serves = services.state === 'on';
  const open = sells || serves || products.state === 'off' || services.state === 'off';
  const first = products.state !== 'none' ? products : services;

  // Nothing is approved yet. The owner can still read and correct what they sent.
  if (!open && tab !== 'kyc' && tab !== 'profile') {
    const shopFirst = first === products;
    return (
      <PartnerAccessGate
        mode="pending" status={first.state === 'waiting' ? 'pending' : 'rejected'} partnerName={first.name}
        message={first.note ? `Our reviewer said: ${first.note}` : null} signingOut={signingOut} onSignOut={() => void signOut()}
        onOpenKyc={() => window.location.assign(shopFirst ? '/partner/retailer' : '/partner/service')} onRefresh={() => void load()}
        switcher={businesses.length > 1 && switcher('left')}
      />
    );
  }

  const shopStats = shopData?.stats || {};
  const serviceStats = serviceData?.stats || {};
  const enquiries = (sells ? shopStats.customerEnquiries || 0 : 0) + (serves ? serviceStats.serviceEnquiries || 0 : 0);
  const sections = ([
    { id: 'overview', label: 'Dashboard', short: 'Home', icon: LayoutDashboard },
    sells && { id: 'orders', label: 'Orders', short: 'Orders', icon: ShoppingBag, count: shopStats.ordersCount || 0 },
    serves && { id: 'appointments', label: 'Bookings', short: 'Bookings', icon: CalendarCheck, count: serviceStats.appointmentsCount || 0 },
    sells && { id: 'products', label: 'Products', short: 'Products', icon: Package },
    serves && { id: 'services', label: 'Services', short: 'Services', icon: Wrench },
    open && { id: 'enquiries', label: 'Enquiries', short: 'Enquiries', icon: MessageSquare, count: enquiries },
    open && (sells || serves) && { id: 'storefront-builder', label: 'Storefront page', icon: Sparkles },
    open && { id: 'reels', label: 'Reels', icon: Clapperboard },
    open && { id: 'jobs', label: 'Jobs', icon: Briefcase },
    { id: 'offer', label: 'What I offer', icon: ToggleRight },
    sells && { id: 'offline-customers', label: 'Walk-in customers', icon: Users },
    serves && { id: 'availability', label: 'Working hours', icon: Clock },
    serves && { id: 'reviews', label: 'Reviews', icon: Star },
    sells && { id: 'shop-profile', label: 'Shop details and hours', icon: Store },
    serves && { id: 'profile', label: 'Service details', icon: UserCog },
    open && (sells || serves) && { id: 'shop-location', label: 'Location', icon: MapPin },
    { id: 'kyc', label: 'Documents', icon: ShieldCheck },
    serves && { id: 'agreements', label: 'Agreements', icon: FileSignature },
  ] as (PartnerSection<BusinessTab> | false)[]).filter((section): section is PartnerSection<BusinessTab> => Boolean(section));
  // An old link can name a section this business doesn't have.
  const current = sections.some((section) => section.id === tab) ? tab : tab === 'profile' ? 'kyc' : 'overview';

  const name = (sells || !serves ? products.name || services.name : services.name) || 'Your business';
  const apart = sells && serves && !sameBusiness(products.name, services.name);
  /** The same section for each half, named only when there are two. */
  const both = (shop: ReactNode, service: ReactNode) => (sells && serves
    ? <div className="space-y-10">{[[products.name, 'Products', shop], [services.name, 'Services', service]].map(([title, kind, part]) => (
        <section key={String(kind)}><h2 className="mb-4 text-xl font-bold">{kind}{apart && <span className="font-normal text-[#546C68]"> · {title}</span>}</h2>{part}</section>
      ))}</div>
    : sells ? shop : serves ? service : null);

  /** A shop and a service with one name share one customer page. */
  const storefront = (half: 'products' | 'services', together = false) => {
    const shop = half === 'products';
    return (
      <StorefrontEditor
        key={half}
        kind={shop ? 'retailer' : 'provider'}
        shop={shop ? shopData?.shop : undefined}
        gold={Boolean(shop ? shopData?.shop?.goldBadge : serviceData?.profile?.goldBadge)}
        products={shop ? shopData?.products || [] : undefined}
        services={!shop || together ? serviceData?.services || [] : undefined}
        reels={(shop ? shopData?.reels : serviceData?.reels) || []}
        onOpen={setTab}
        onSaved={(message) => { setToast(message); void load(); }}
      />
    );
  };

  const waiting = (['products', 'services'] as const).filter((kind) => offers[kind].state === 'waiting' || offers[kind].state === 'rejected');
  const stats = ([
    sells && { label: 'Orders', value: shopStats.ordersCount || 0, onOpen: () => setTab('orders') },
    serves && { label: 'Bookings', value: serviceStats.appointmentsCount || 0, onOpen: () => setTab('appointments') },
    (sells || serves) && { label: 'Enquiries', value: enquiries, onOpen: () => setTab('enquiries') },
    sells && { label: 'Products', value: shopStats.productListings || 0, onOpen: () => setTab('products') },
    serves && { label: 'Services', value: (serviceData?.services || []).length, onOpen: () => setTab('services') },
    serves && { label: 'Average rating', value: serviceStats.ratingAverage ? Number(serviceStats.ratingAverage).toFixed(1) : 'None yet', onOpen: () => setTab('reviews') },
  ] as (Stat | false)[]).filter((stat): stat is Stat => Boolean(stat));

  return (
    <PartnerShell kind="Business" name={name} sections={sections} current={current} onChoose={setTab} signingOut={signingOut} onSignOut={() => void signOut()} toast={toast} switcher={switcher}>
      <DashboardBanner
        eyebrow={sells && serves ? 'Products and services' : sells ? 'Products' : serves ? 'Services' : 'Your business'}
        gold={Boolean((sells && shopData?.shop?.goldBadge) || (serves && serviceData?.profile?.goldBadge))}
        title={name}
        subtitle={sells && serves ? 'Your orders, bookings and customer enquiries in one place.' : sells ? 'Your orders, products and customer enquiries in one place.' : 'Your bookings, services and customer enquiries in one place.'}
      />

      {open && waiting.map((kind) => (
        <div key={kind} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#F5F8F6] p-4">
          <p className="min-w-0 flex-1 text-[15px]">
            <strong>{offers[kind].state === 'waiting' ? `We’re checking your ${kind}.` : `Your ${kind} need a change.`}</strong>{' '}
            <span className="text-[#546C68]">{offers[kind].note || 'Customers will see them as soon as our team approves.'}</span>
          </p>
          <button type="button" onClick={() => setTab('kyc')} className="min-h-11 rounded-xl border border-[#CFDDD8] bg-white px-4 font-semibold hover:border-[#0B7268]">See details</button>
        </div>
      ))}

      {current === 'overview' && stats.length > 0 && <StatRow stats={stats} />}
      {current === 'overview' && open && (
        <section>
          <h2 className="mb-3 text-xl font-bold">Manage your business</h2>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
            {sections.filter((section) => !section.short && section.id !== 'overview').map(({ id, label, icon: Icon }) => (
              <li key={id}>
                <button type="button" onClick={() => { setTab(id); window.scrollTo(0, 0); }} className="flex h-full min-h-16 w-full items-center gap-3 rounded-2xl border border-[#DAE5E1] p-3 text-left text-[15px] font-semibold leading-snug hover:border-[#0B7268] hover:bg-[#F5F8F6] sm:p-4">
                  <Icon className="h-5 w-5 shrink-0 text-[#0B7268]" /> {label}
                </button>
              </li>
            ))}
            <li>
              <a href={ANDROID_APPS.business.file} download={ANDROID_APPS.business.name} className="flex h-full min-h-16 items-center gap-3 rounded-2xl border border-[#DAE5E1] p-3 text-[15px] font-semibold leading-snug hover:border-[#0B7268] hover:bg-[#F5F8F6] sm:p-4">
                <Download className="h-5 w-5 shrink-0 text-[#0B7268]" /> Business app for Android
              </a>
            </li>
          </ul>
        </section>
      )}
      {current === 'overview' && !sells && !serves && <p className="text-[#546C68]">Both parts of your business are off. Open “What I offer” to turn one on.</p>}
      {current === 'offer' && <OfferSettings offers={offers} onChanged={(message) => { setToast(message); void load(); }} />}
      {current === 'enquiries' && both(shopData?.shop && <OwnerEnquiries merchantId={shopData.shop.id} />, serviceData?.profile && <OwnerEnquiries merchantId={serviceData.profile.id} />)}
      {current === 'shop-location' && (apart
        ? both(<OwnerProfile kind="retailer" part="location" />, <OwnerProfile kind="provider" part="location" />)
        : <OwnerProfile kind={sells ? 'retailer' : 'provider'} part="location" shared={sells && serves} />)}
      {current === 'kyc' && (
        <div className="space-y-10">
          {/* A half still being checked can be corrected here in full. */}
          {products.state !== 'none' && <OwnerProfile kind="retailer" part={sells ? 'documents' : 'all'} heading={services.state === 'none' ? undefined : 'Products'} />}
          {services.state !== 'none' && <OwnerProfile kind="provider" part={serves ? 'documents' : 'all'} heading={products.state === 'none' ? undefined : 'Services'} />}
        </div>
      )}
      {current === 'jobs' && both(<OwnerJobs portal="retailer" />, <OwnerJobs portal="service" />)}

      {current === 'storefront-builder' && (apart
        ? both(storefront('products'), storefront('services'))
        : storefront(sells ? 'products' : 'services', sells && serves))}

      {current === 'reels' && <OwnerReels sells={sells} serves={serves} />}

      {shopData?.shop && sells && <ShopSections tab={current} setTab={setTab} data={shopData} reload={load} showToast={setToast} />}
      {serviceData?.profile && serves && <ServiceSections tab={current} data={serviceData} reload={load} showToast={setToast} />}
    </PartnerShell>
  );
}
