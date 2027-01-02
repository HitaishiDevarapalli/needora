'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import {
  Award, Briefcase, CalendarCheck, Clapperboard, Download, Clock, FileSignature, Images, LayoutDashboard, MapPin, Megaphone, MessageSquare, Package, ScrollText, ShieldCheck, ShoppingBag, Sparkles, Star, Store,
  ToggleRight, UserCog, Users, Wrench, Mic } from 'lucide-react';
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
import GoldPlan, { GoldReminder } from './GoldPlan';
import PriceCardEditor from './PriceCardEditor';
import StorePhotos from './StorePhotos';
import OfferSettings from './OfferSettings';
import ServiceSections from './ServiceSections';
import StorefrontEditor from './StorefrontEditor';
import StoryDesk from './StoryDesk';
import StockDesk from './StockDesk';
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
  const [half, setHalf] = useState<'products' | 'services'>('products');
  const [show, setShow] = useState<'all' | 'products' | 'services'>('all');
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
  const pair = sells && serves;
  const sections = ([
    { id: 'overview', label: 'Dashboard', short: 'Home', icon: LayoutDashboard },
    { id: 'offer', label: 'What I offer', icon: ToggleRight },
    sells && { id: 'orders', label: pair ? 'Orders and bookings' : 'Orders', short: 'Orders', icon: ShoppingBag, count: (shopStats.ordersCount || 0) + (pair ? serviceStats.appointmentsCount || 0 : 0) },
    sells && { id: 'products', label: pair ? 'Products and services' : 'Products', short: pair ? 'Items' : 'Products', icon: Package },
    sells && { id: 'stock', label: 'Stock by voice', icon: Mic },
    sells && { id: 'offline-customers', label: 'Walk-in customers', icon: Users },
    sells && { id: 'shop-profile', label: pair ? 'Business details and hours' : 'Shop details and hours', icon: Store },
    // With products as well, these three sit inside the pages above.
    serves && !pair && { id: 'appointments', label: 'Bookings', short: 'Bookings', icon: CalendarCheck, count: serviceStats.appointmentsCount || 0 },
    serves && !pair && { id: 'services', label: 'Services', short: 'Services', icon: Wrench },
    serves && !pair && { id: 'availability', label: 'Working hours', icon: Clock },
    serves && { id: 'reviews', label: 'Reviews', icon: Star },
    serves && !pair && { id: 'profile', label: 'Service details', icon: UserCog },
    serves && { id: 'agreements', label: 'Agreements', icon: FileSignature },
    open && { id: 'enquiries', label: 'Enquiries', short: 'Enquiries', icon: MessageSquare, count: enquiries },
    open && (sells || serves) && { id: 'storefront-builder', label: 'Storefront page', icon: Sparkles },
    open && (sells || serves) && { id: 'photos', label: sells ? 'Store photos' : 'Work photos', icon: Images },
    open && (sells || serves) && { id: 'price-card', label: 'Menu or rate card', icon: ScrollText },
    open && { id: 'gold', label: 'Gold badge', icon: Award },
    open && { id: 'reels', label: 'Reels and stories', icon: Clapperboard },
    open && { id: 'jobs', label: 'Jobs', icon: Briefcase },
    open && (sells || serves) && { id: 'shop-location', label: 'Location', icon: MapPin },
    { id: 'kyc', label: 'Documents', icon: ShieldCheck },
  ] as (PartnerSection<BusinessTab> | false)[]).filter((section): section is PartnerSection<BusinessTab> => Boolean(section));
  // An old link can name a section this business doesn't have.
  const joined = (pair && ({ appointments: 'orders', services: 'products', availability: 'shop-profile', profile: 'shop-profile' } as Partial<Record<BusinessTab, BusinessTab>>)[tab]) || tab;
  const current = sections.some((section) => section.id === joined) ? joined : tab === 'profile' ? 'kyc' : 'overview';

  const name = (sells || !serves ? products.name || services.name : services.name) || 'Your business';
  const apart = sells && serves && !sameBusiness(products.name, services.name);
  /** One half at a time, for a business whose products and services carry different names and so have a page each. */
  const both = (shop: ReactNode, service: ReactNode) => (pair
    ? (
      <div className="space-y-6">
        <div role="tablist" aria-label="Products or services" className="inline-flex rounded-xl bg-[#E3F1EC] p-1">
          {([['products', 'Products', products.name], ['services', 'Services', services.name]] as const).map(([id, label, title]) => (
            <button key={id} type="button" role="tab" aria-selected={half === id} onClick={() => setHalf(id)} className={`min-h-11 rounded-lg px-6 font-semibold ${half === id ? 'bg-white text-[#0C2422] shadow-sm' : 'text-[#546C68] hover:text-[#0C2422]'}`}>
              {label}{apart && <span className="hidden font-normal sm:inline"> · {title}</span>}
            </button>
          ))}
        </div>
        <div key={half} role="tabpanel">{half === 'products' ? shop : service}</div>
      </div>
    )
    : sells ? shop : serves ? service : null);

  /** Products and services on one page, with a way to see only one of them. */
  const together = (shopName: string, shop: ReactNode, serviceName: string, service: ReactNode) => (pair ? (
    <div className="space-y-8">
      <div role="group" aria-label="Show" className="inline-flex max-w-full overflow-x-auto rounded-xl bg-[#E3F1EC] p-1">
        {([['all', 'All'], ['products', shopName], ['services', serviceName]] as const).map(([id, label]) => (
          <button key={id} type="button" aria-pressed={show === id} onClick={() => setShow(id)} className={`min-h-11 whitespace-nowrap rounded-lg px-5 font-semibold ${show === id ? 'bg-white text-[#0C2422] shadow-sm' : 'text-[#546C68] hover:text-[#0C2422]'}`}>{label}</button>
        ))}
      </div>
      <div hidden={show === 'services'}>{shop}</div>
      <div hidden={show === 'products'}>{service}</div>
    </div>
  ) : sells ? shop : service);
  const openPart = (id: BusinessTab, part: typeof show) => { setShow(part); setTab(id); window.scrollTo(0, 0); };

  /** A shop and a service with one name share one customer page. */
  const storefront = (half: 'products' | 'services', together = false) => {
    const shop = half === 'products';
    return (
      <StorefrontEditor
        key={half}
        kind={shop ? 'retailer' : 'provider'}
        shop={shop ? shopData?.shop : undefined}
        gold={shop ? shopData?.shop?.goldBadge : serviceData?.profile?.goldBadge}
        products={shop ? shopData?.products || [] : undefined}
        services={!shop || together ? serviceData?.services || [] : undefined}
        reels={(shop ? shopData?.reels : serviceData?.reels) || []}
        onOpen={setTab}
        onSaved={(message) => { setToast(message); void load(); }}
      />
    );
  };

  const waiting = (['products', 'services'] as const).filter((kind) => offers[kind].state === 'waiting' || offers[kind].state === 'rejected');
  const productStats: Stat[] = [
    { label: 'Orders', value: shopStats.ordersCount || 0, onOpen: () => openPart('orders', 'products') },
    { label: 'Products', value: shopStats.productListings || 0, onOpen: () => openPart('products', 'products') },
    { label: 'Enquiries', value: shopStats.customerEnquiries || 0, onOpen: () => setTab('enquiries') },
  ];
  const serviceStatsRow: Stat[] = [
    { label: 'Bookings', value: serviceStats.appointmentsCount || 0, onOpen: () => openPart('appointments', 'services') },
    { label: 'Services', value: (serviceData?.services || []).length, onOpen: () => openPart('services', 'services') },
    { label: 'Enquiries', value: serviceStats.serviceEnquiries || 0, onOpen: () => setTab('enquiries') },
    { label: 'Average rating', value: serviceStats.ratingAverage ? Number(serviceStats.ratingAverage).toFixed(1) : 'None yet', onOpen: () => setTab('reviews') },
  ];
  const allStats: Stat[] = pair
    ? [productStats[0], serviceStatsRow[0], productStats[1], serviceStatsRow[1], { label: 'Enquiries', value: enquiries, onOpen: () => setTab('enquiries') }, serviceStatsRow[3]]
    : sells ? productStats : serviceStatsRow;
  const tiles = sections.filter((section) => !section.short);

  return (
    <PartnerShell kind="Business" name={name} sections={sections} current={current} onChoose={setTab} signingOut={signingOut} onSignOut={() => void signOut()} toast={toast} switcher={switcher}>
      <DashboardBanner
        eyebrow={sells && serves ? 'Products and services' : sells ? 'Products' : serves ? 'Services' : 'Your business'}
        gold={(sells && shopData?.shop?.goldBadge) || (serves && serviceData?.profile?.goldBadge)}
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

      {current === 'overview' && open && <GoldReminder onOpen={() => setTab('gold')} />}
      {current === 'overview' && (sells || serves) && <StatRow stats={allStats} />}
      {current === 'overview' && pair && (['products', 'services'] as const).filter((kind) => !(kind === 'products' ? shopStats.productListings : serviceData?.services?.length)).map((kind) => (
        <div key={kind} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#F5F8F6] p-4">
          <p className="min-w-0 flex-1 basis-60 text-[15px]"><strong>You haven’t added any {kind} yet.</strong> <span className="text-[#546C68]">Customers see {kind} on your page after you add them.</span></p>
          <button type="button" onClick={() => openPart('products', kind)} className="min-h-11 rounded-xl bg-[#0B7268] px-4 font-semibold text-white hover:bg-[#095A54]">Add a {kind.slice(0, -1)}</button>
        </div>
      ))}
      {current === 'overview' && open && (
        <section>
          <h2 className="mb-3 text-xl font-bold">Manage your business</h2>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
            {tiles.map(({ id, label, icon: Icon }) => (
                <li key={id}>
                  <button type="button" onClick={() => { setTab(id); window.scrollTo(0, 0); }} className="flex h-full min-h-16 w-full items-center gap-3 rounded-2xl border border-[#DAE5E1] p-3 text-left text-[15px] font-semibold leading-snug hover:border-[#0B7268] hover:bg-[#F5F8F6] sm:p-4">
                    <Icon className="h-5 w-5 shrink-0 text-[#0B7268]" /> {label}
                  </button>
                </li>
            ))}
            {open && (sells || serves) && (
              <li>
                <Link href="/advertise" className="flex h-full min-h-16 items-center gap-3 rounded-2xl border border-[#DAE5E1] p-3 text-[15px] font-semibold leading-snug hover:border-[#0B7268] hover:bg-[#F5F8F6] sm:p-4">
                  <Megaphone className="h-5 w-5 shrink-0 text-[#0B7268]" /> Advertise
                </Link>
              </li>
            )}
            <li>
              <a href={ANDROID_APPS.business.file} download={ANDROID_APPS.business.name} className="flex h-full min-h-16 items-center gap-3 rounded-2xl border border-[#DAE5E1] p-3 text-[15px] font-semibold leading-snug hover:border-[#0B7268] hover:bg-[#F5F8F6] sm:p-4">
                <Download className="h-5 w-5 shrink-0 text-[#0B7268]" /> Business app for Android
              </a>
            </li>
          </ul>
        </section>
      )}
      {current === 'overview' && !sells && !serves && <p className="text-[#546C68]">Both parts of your business are off. Open “What I offer” to turn one on.</p>}
      {current === 'gold' && <GoldPlan onChanged={() => void load()} />}
      {current === 'offer' && <OfferSettings offers={offers} onChanged={(message) => { setToast(message); void load(); }} />}
      {current === 'enquiries' && <OwnerEnquiries key={openId} businessIds={[sells && shopData?.shop?.id, serves && serviceData?.profile?.id].filter(Boolean).join()} />}
      {current === 'shop-location' && (apart
        ? both(<OwnerProfile kind="retailer" part="location" />, <OwnerProfile kind="provider" part="location" />)
        : <OwnerProfile kind={sells ? 'retailer' : 'provider'} part="location" shared={sells && serves} />)}
      {current === 'kyc' && (
        /* A half still being checked can be corrected here in full. */
        <div className="space-y-6">
          {products.state !== 'none' && <OwnerProfile kind="retailer" part={sells ? 'documents' : 'all'} heading={services.state !== 'none' ? 'Products' : undefined} />}
          {services.state !== 'none' && <OwnerProfile kind="provider" part={serves ? 'documents' : 'all'} heading={products.state !== 'none' ? 'Services' : undefined} />}
        </div>
      )}
      {current === 'stock' && <StockDesk />}
      {current === 'jobs' && <OwnerJobs portals={pair ? 'retailer,service' : sells ? 'retailer' : 'service'} />}

      {current === 'storefront-builder' && (apart
        ? both(storefront('products'), storefront('services'))
        : storefront(sells ? 'products' : 'services', sells && serves))}

      {current === 'photos' && (apart
        ? both(<StorePhotos key="shop" kind="retailer" onSaved={setToast} />, <StorePhotos key="service" kind="provider" onSaved={setToast} />)
        : <StorePhotos kind={sells ? 'retailer' : 'provider'} onSaved={setToast} />)}
      {current === 'price-card' && (
        /* One card for the whole business. A second one saved earlier can still be changed. */
        <div className="space-y-12">
          <PriceCardEditor key="first" kind={sells ? 'retailer' : 'provider'} onSaved={setToast} />
          {pair && serviceData?.profile?.hasCard && <PriceCardEditor key="second" kind="provider" onSaved={setToast} />}
        </div>
      )}
      {current === 'reels' && (sells || serves) && <StoryDesk name={name} />}
      {current === 'reels' && (sells || serves) && <OwnerReels sells={sells} serves={serves} />}

      {(() => {
        const shopPart = (id: BusinessTab) => shopData?.shop && sells && <ShopSections tab={id} setTab={setTab} data={shopData} reload={load} showToast={setToast} />;
        const servicePart = (id: BusinessTab) => serviceData?.profile && serves && <ServiceSections tab={id} data={serviceData} reload={load} joined={pair && !apart} />;
        if (pair && current === 'orders') return together('Orders', shopPart('orders'), 'Bookings', servicePart('appointments'));
        if (pair && current === 'products') return together('Products', shopPart('products'), 'Services', servicePart('services'));
        if (pair && current === 'shop-profile') return <>{shopPart('shop-profile')}{servicePart('profile')}{servicePart('availability')}</>;
        return <>{shopPart(current)}{servicePart(current)}</>;
      })()}
    </PartnerShell>
  );
}
