"use client";
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MapPin, ChevronDown, ArrowUpRight, ArrowRight, Search, ShoppingBag, Menu, X, User, LogOut, Store, Wrench, ShieldCheck, LocateFixed, Check, Heart } from 'lucide-react';
import NeedoraLogo from '@/components/NeedoraLogo';
import PlacesAutocompleteInput, { type PlaceSelection } from '@/components/maps/PlacesAutocompleteInput';
import { checkResponseForMapsQuota } from '@/components/maps/MapsQuotaBanner';
import { DEFAULT_CITY, getStoredCity, setStoredCity } from '@/lib/preferences';
import { clearCachedAccount, syncServerStorage } from '@/lib/storage';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser';
import type { UnifiedUserSession } from '@/lib/rbac';
import { useLanguage } from '@/context/LanguageContext';

const SESSION_SNAP_KEY = 'needora_header_session_v1';

const links = [
  { key: 'nav.shops', label: 'Retailers', href: '/shops' },
  { key: 'nav.products', label: 'Products', href: '/products' },
  { key: 'nav.services', label: 'Category Services', href: '/services' },
  { key: 'nav.productReels', label: 'Product Reels', href: '/reels?type=product' },
  { key: 'nav.serviceReels', label: 'Service Reels', href: '/reels?type=service' },
];

const NAV_DROPDOWNS = [
  {
    id: 'discover',
    label: 'Discover',
    hint: 'Retailers · Products',
    href: '/explore',
    items: [
      { label: 'Retailers', desc: 'Verified local shops & boutiques', href: '/shops' },
      { label: 'Products', desc: 'Curated everyday & regional finds', href: '/products' },
    ],
  },
  {
    id: 'services',
    label: 'Services',
    hint: 'Category Services',
    href: '/services',
    items: [
      { label: 'Category Services', desc: 'Trusted home & personal experts', href: '/services' },
      { label: 'All Departments', desc: 'Browse all local service categories', href: '/categories' },
    ],
  },
  {
    id: 'reels',
    label: 'Reels',
    hint: 'Products | Services',
    href: '/reels',
    items: [
      { label: 'Product Reels', desc: 'Watch local store & product demos', href: '/reels?type=product' },
      { label: 'Service Reels', desc: 'See verified experts in action', href: '/reels?type=service' },
    ],
  },
];

const cities = [
  'Nidamanuru, Andhra Pradesh',
  'Vijayawada, Andhra Pradesh',
  'Ramavarapadu, Andhra Pradesh',
  'Benz Circle, Vijayawada',
  'Patamata, Vijayawada',
  'Labbipet, Vijayawada',
];

const UTILITY_TAGLINES = [
  'Discover the Good Nearby · Nidamanuru, Vijayawada & Ramavarapadu',
  'Trusted Local Shops · Zero Commission Direct Orders',
  'Verified Home Experts · Instant Live Slot Booking',
  'Meet Dora AI · English, తెలుగు & हिंदी City Guide',
];

export default function Header({
  onOpenSearch,
}: {
  onOpenSearch?: () => void;
  onOpenAuth?: (mode: 'login' | 'signup') => void;
}) {
  const pathname = usePathname();
  const { t } = useLanguage();
  const [city, setCity] = useState(DEFAULT_CITY);
  const [session, setSession] = useState<UnifiedUserSession | null>(null);
  const [authLoaded, setAuthLoaded] = useState(false);
  const [count, setCount] = useState(0);
  const [menu, setMenu] = useState(false);
  const [account, setAccount] = useState(false);
  const [location, setLocation] = useState(false);
  const [cityQuery, setCityQuery] = useState('');
  const [locationError, setLocationError] = useState('');
  const [detecting, setDetecting] = useState(false);
  const [utilityIndex, setUtilityIndex] = useState(0);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const timer = window.setInterval(() => {
      setUtilityIndex((prev) => (prev + 1) % UTILITY_TAGLINES.length);
    }, 3000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    try {
      const snap = sessionStorage.getItem(SESSION_SNAP_KEY);
      if (snap) {
        const parsed = JSON.parse(snap) as UnifiedUserSession;
        if (parsed?.userId) setSession(parsed);
      }
    } catch {
      // Ignore snapshot parse issues
    }
  }, []);

  const load = useCallback(async () => {
    try {
      const response = await fetch('/api/auth/session', { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) return;
      if (data.authenticated && data.session) {
        setSession(data.session);
        try {
          sessionStorage.setItem(SESSION_SNAP_KEY, JSON.stringify(data.session));
        } catch {
          // Ignore storage quota issues
        }
        const basket = await fetch('/api/cart', { cache: 'no-store' });
        if (basket.ok) {
          const body = await basket.json();
          setCount((body.items || []).reduce((sum: number, item: any) => sum + item.quantity, 0));
        }
      } else {
        setSession(null);
        setCount(0);
        try {
          sessionStorage.removeItem(SESSION_SNAP_KEY);
        } catch {
          // Ignore
        }
      }
    } catch {
      // Keep cached UI session if transient network glitch
    } finally {
      setAuthLoaded(true);
    }
  }, []);

  useEffect(() => {
    setCity(getStoredCity());
    void load();
    void syncServerStorage().catch(() => {});
    const cityUpdate = () => setCity(getStoredCity());
    const refresh = () => void load();
    window.addEventListener('needora_city_change', cityUpdate);
    window.addEventListener('needora_storage_update', refresh);
    window.addEventListener('needora_auth_update', refresh);
    window.addEventListener('needora_cart_update', refresh);
    window.addEventListener('focus', refresh);
    const close = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setAccount(false);
    };
    document.addEventListener('pointerdown', close);
    return () => {
      window.removeEventListener('needora_city_change', cityUpdate);
      window.removeEventListener('needora_storage_update', refresh);
      window.removeEventListener('needora_auth_update', refresh);
      window.removeEventListener('needora_cart_update', refresh);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('pointerdown', close);
    };
  }, [load]);

  useEffect(() => {
    setMenu(false);
    setAccount(false);
    void load();
  }, [pathname, load]);

  useEffect(() => {
    if (!location && !menu) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setLocation(false);
        setMenu(false);
      }
    };
    window.addEventListener('keydown', close);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', close);
    };
  }, [location, menu]);

  const choose = (
    value: string,
    coords?: {
      formattedAddress?: string;
      locality?: string;
      city?: string;
      state?: string;
      country?: string;
      postalCode?: string;
      latitude?: number;
      longitude?: number;
    }
  ) => {
    setCity(value);
    setStoredCity(value);
    setLocation(false);
    setLocationError('');
    if (coords?.latitude != null && coords?.longitude != null) {
      void fetch('/api/customer/location', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(coords),
      }).catch(() => {});
    }
  };

  const choosePlace = (place: PlaceSelection) => {
    choose(place.city || place.formattedAddress, place);
    setCityQuery('');
  };

  const detect = () => {
    if (!navigator.geolocation) {
      setLocationError('Choose your neighbourhood from the list below.');
      return;
    }
    setDetecting(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const response = await fetch(`/api/maps/geocode?lat=${position.coords.latitude}&lng=${position.coords.longitude}`);
          const data = await response.json().catch(() => ({}));
          checkResponseForMapsQuota(response, data);
          const hit = data.results?.[0];
          if (!response.ok || !hit) {
            throw new Error('Choose your neighbourhood below.');
          }
          choose(hit.locality || hit.city || hit.formattedAddress, {
            ...hit,
            accuracyMeters: Math.round(position.coords.accuracy),
          });
        } catch (error) {
          setLocationError(error instanceof Error ? error.message : 'Unable to detect your neighbourhood.');
        } finally {
          setDetecting(false);
        }
      },
      () => {
        setDetecting(false);
        setLocationError('Location wasn’t shared. Choose your neighbourhood below.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const logout = async () => {
    const response = await fetch('/api/auth/session', { method: 'DELETE' });
    if (!response.ok) return;
    await getSupabaseBrowserClient()?.auth.signOut();
    clearCachedAccount();
    try {
      sessionStorage.removeItem(SESSION_SNAP_KEY);
    } catch {
      // Ignore
    }
    setSession(null);
    setAccount(false);
    setCount(0);
    window.location.assign('/');
  };

  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const closeOnOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    const closeOnEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenDropdown(null);
    };
    document.addEventListener('pointerdown', closeOnOutside);
    window.addEventListener('keydown', closeOnEsc);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutside);
      window.removeEventListener('keydown', closeOnEsc);
    };
  }, []);

  const nav = (
    <>
      {NAV_DROPDOWNS.map((group) => {
        const isGroupActive = group.items.some((i) => pathname?.startsWith(i.href.split('?')[0]));
        const isOpen = openDropdown === group.id;
        return (
          <div
            key={group.id}
            className="relative flex items-center"
            onMouseEnter={() => setOpenDropdown(group.id)}
            onMouseLeave={() => setOpenDropdown((cur) => (cur === group.id ? null : cur))}
          >
            <button
              type="button"
              onClick={() => setOpenDropdown((cur) => (cur === group.id ? null : group.id))}
              aria-expanded={isOpen}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-semibold transition-colors cursor-pointer ${
                isGroupActive || isOpen
                  ? 'bg-[#F4D9A0]/45 text-[#584632]'
                  : 'text-[#584632] hover:bg-[#F4D9A0]/40 hover:text-[#584632]'
              }`}
            >
              <span>{group.label}</span>
              <ChevronDown
                size={14}
                className={`transition-transform duration-150 ${isOpen ? 'rotate-180 text-[#C8792C]' : ''}`}
              />
            </button>

            {isOpen && (
              <div className="absolute left-0 top-full z-50 pt-2">
                <div className="w-60 rounded-2xl border border-[#584632]/15 bg-white p-2 shadow-[0_18px_36px_-18px_rgba(88,70,50,0.28)]">
                  {group.items.map((sub) => (
                    <Link
                      key={sub.href}
                      href={sub.href}
                      onClick={() => setOpenDropdown(null)}
                      className="block rounded-xl px-3 py-2.5 transition-colors hover:bg-[#F4D9A0]/40"
                    >
                      <div className="text-xs font-bold text-[#584632]">{sub.label}</div>
                      <div className="text-[11px] text-[#6E5A47]">{sub.desc}</div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })}
      <button
        type="button"
        onClick={() => window.dispatchEvent(new CustomEvent('needora_open_dora', { detail: {} }))}
        className="inline-flex items-center rounded-full px-3 py-1.5 text-sm font-semibold text-[#584632] transition-colors hover:bg-[#F4D9A0]/40 cursor-pointer whitespace-nowrap"
      >
        Ask Dora
      </button>
    </>
  );

  return (
    <>
      <header className="premium-header !bg-white border-b border-[#584632]/15">
        <div className="premium-container header-main">
          <Link href="/" aria-label="Needora home" className="brand-link">
            <NeedoraLogo size="lg" />
          </Link>
          <button className="header-location" onClick={() => setLocation(true)} aria-haspopup="dialog">
            <MapPin size={16} className="text-[#C8792C]" />
            <span>
              <small>{t('nav.neighbourhood', 'YOUR NEIGHBOURHOOD')}</small>
              <strong className="text-[#584632]">{city.split(',')[0]}</strong>
            </span>
            <ChevronDown size={13} className="text-[#584632]" />
          </button>

          <nav ref={navRef} className="desktop-navigation" aria-label="Main navigation">
            {nav}
          </nav>

          <div className="header-actions">
            <Link
              className="header-business-link"
              href="/profile/become-merchant"
            >
              List your business <ArrowUpRight size={14} />
            </Link>
            <button
              className="header-icon header-search hover:!bg-[#F4D9A0]/40 !text-[#584632]"
              aria-label="Search Needora"
              title="Search"
              onClick={() => (onOpenSearch ? onOpenSearch() : window.location.assign('/search'))}
            >
              <Search size={19} />
            </button>
            {session && (
              <Link
                href="/saved"
                className="header-icon hover:!bg-[#F4D9A0]/40 !text-[#584632]"
                aria-label="Saved items"
                title="Saved"
              >
                <Heart size={19} />
              </Link>
            )}

            {session ? (
              <div ref={menuRef} className="account-menu-wrap">
                <button
                  className="header-account"
                  aria-expanded={account}
                  aria-label="Account menu"
                  onClick={() => setAccount((value) => !value)}
                >
                  <span>{(session.name || session.email || 'N').slice(0, 1).toUpperCase()}</span>
                  <ChevronDown size={13} />
                </button>
                {account && (
                  <div className="account-menu">
                    <div>
                      <strong>{session.name || 'Your account'}</strong>
                      <small>{session.email}</small>
                    </div>
                    <Link href="/profile">
                      <User size={16} /> {t('nav.yourAccount', 'Your account')}
                    </Link>
                    <Link href="/profile/saved">
                      <Heart size={16} /> {t('nav.saved', 'Saved favourites')}
                    </Link>
                    <Link href="/orders">
                      <ShoppingBag size={16} /> {t('nav.orders', 'Orders & bookings')}
                    </Link>
                    {session.retailerStatus !== 'none' && (
                      <Link href="/retailer">
                        <Store size={16} /> Retailer workspace
                      </Link>
                    )}
                    {session.serviceStatus !== 'none' && (
                      <Link href="/service-partner">
                        <Wrench size={16} /> Service workspace
                      </Link>
                    )}
                    {(session.retailerStatus === 'none' || session.serviceStatus === 'none') && (
                      <Link href="/profile/become-merchant">
                        <Store size={16} /> {t('nav.forBusinesses', 'Become a Partner')}
                      </Link>
                    )}
                    {session.roles.some((role) =>
                      ['admin', 'super_admin', 'content_manager', 'moderator', 'verification_manager'].includes(role)
                    ) && (
                      <Link href="/admin">
                        <ShieldCheck size={16} /> Admin workspace
                      </Link>
                    )}
                    <button onClick={() => void logout()}>
                      <LogOut size={16} /> {t('nav.signOut', 'Sign out')}
                    </button>
                  </div>
                )}
              </div>
            ) : !authLoaded ? (
              <Link className="header-sign-in opacity-80" href={`/login?next=${encodeURIComponent(pathname || '/')}`}>
                {t('nav.signIn', 'Sign in')} <ArrowUpRight size={14} />
              </Link>
            ) : (
              <Link className="header-sign-in" href={`/login?next=${encodeURIComponent(pathname || '/')}`}>
                {t('nav.signIn', 'Sign in')} <ArrowUpRight size={14} />
              </Link>
            )}

            <button
              className="header-mobile-toggle header-icon"
              aria-label={menu ? 'Close navigation' : 'Open navigation'}
              aria-expanded={menu}
              onClick={() => setMenu((value) => !value)}
            >
              {menu ? <X size={23} /> : <Menu size={23} />}
            </button>
          </div>
        </div>
      </header>

      {menu && (
        <div className="mobile-navigation">
          <nav aria-label="Mobile navigation">
            <Link href="/profile/become-merchant" onClick={() => setMenu(false)}>
              List your business <ArrowUpRight size={18} />
            </Link>
            {!session && authLoaded && (
              <Link href="/login">
                Sign in to Needora <ArrowUpRight size={18} />
              </Link>
            )}
            {links.map((item) => (
              <Link key={item.href} href={item.href} onClick={() => setMenu(false)}>
                {item.label} <ArrowUpRight size={18} />
              </Link>
            ))}
            {session && (
              <Link href="/saved" onClick={() => setMenu(false)}>
                Saved <ArrowUpRight size={18} />
              </Link>
            )}
            <Link href="/events" onClick={() => setMenu(false)}>
              Local events <ArrowUpRight size={18} />
            </Link>
            <Link href="/dora">
              Dora AI Assistant <ArrowUpRight size={18} />
            </Link>
            <Link href="/profile">
              Customer Dashboard <ArrowUpRight size={18} />
            </Link>
            <Link href="/retailer">
              Retailer Dashboard <ArrowUpRight size={18} />
            </Link>
            <Link href="/service-partner">
              Service Partner Dashboard <ArrowUpRight size={18} />
            </Link>
            <Link href="/admin">
              Admin Dashboard <ArrowUpRight size={18} />
            </Link>
          </nav>
          <p>Good things. Great people. Closer to you.</p>
        </div>
      )}

      {location && (
        <div className="premium-modal-backdrop" onClick={() => setLocation(false)}>
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="location-title"
            className="location-dialog nd-3d-surface"
            onClick={(event) => event.stopPropagation()}
          >
            <button className="premium-modal-close" aria-label="Close neighbourhood selection" onClick={() => setLocation(false)}>
              <X size={20} />
            </button>
            <span className="eyebrow">MAKE IT LOCAL</span>
            <h2 id="location-title">Where’s your neighbourhood?</h2>
            <p>Explore trusted shops, products &amp; services across Nidamanuru, Vijayawada &amp; Ramavarapadu.</p>
            <PlacesAutocompleteInput
              value={cityQuery}
              onChange={setCityQuery}
              onSelect={choosePlace}
              placeholder="Search Nidamanuru, Vijayawada, Ramavarapadu..."
              className="my-3"
            />
            <button className="detect-location" disabled={detecting} onClick={detect}>
              <LocateFixed size={18} />
              {detecting ? 'Finding your neighbourhood…' : 'Use my current location'}
              <ArrowRight size={17} />
            </button>
            {locationError && (
              <p role="alert" className="auth-alert error">
                {locationError}
              </p>
            )}
            <span className="eyebrow">EXPLORE NEAR YOU</span>
            <div className="city-options">
              {cities
                .filter((value) => value.toLowerCase().includes(cityQuery.toLowerCase()))
                .map((value) => (
                  <button onClick={() => choose(value)} key={value}>
                    <MapPin size={17} />
                    <span>
                      {value.split(',')[0]}
                      <small>{value.split(',')[1]}</small>
                    </span>
                    {city === value ? <Check size={17} /> : <ArrowUpRight size={15} />}
                  </button>
                ))}
            </div>
          </section>
        </div>
      )}
    </>
  );
}
