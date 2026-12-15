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
  { key: 'nav.discover', label: 'Discover', href: '/explore' },
  { key: 'nav.shops', label: 'Shops', href: '/shops' },
  { key: 'nav.products', label: 'Products', href: '/products' },
  { key: 'nav.services', label: 'Services', href: '/services' },
  { key: 'nav.reels', label: 'Reels', href: '/videos' },
  { key: 'nav.maps', label: 'Map', href: '/locations' },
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

  const nav = (
    <>
      {links.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={pathname?.startsWith(item.href) ? 'page' : undefined}
          className={pathname?.startsWith(item.href) ? 'active' : ''}
        >
          {t(item.key, item.label)}
        </Link>
      ))}
    </>
  );

  return (
    <>
      <div className="site-utility">
        <div className="premium-container">
          <span key={utilityIndex} className="transition-opacity duration-300">
            <span className="live-dot" /> {UTILITY_TAGLINES[utilityIndex]}
          </span>
          <div>
            <Link href="/profile">Customer</Link>
            <Link href="/retailer">Retailer</Link>
            <Link href="/service-partner">Service Partner</Link>
            <Link href="/admin">Admin</Link>
            <Link href="/profile/help">{t('nav.help', 'Help & support')}</Link>
          </div>
        </div>
      </div>

      <header className="premium-header">
        <div className="premium-container header-main">
          <Link href="/" aria-label="Needora home" className="brand-link">
            <NeedoraLogo size="lg" />
          </Link>
          <button className="header-location" onClick={() => setLocation(true)} aria-haspopup="dialog">
            <MapPin size={16} />
            <span>
              <small>{t('nav.neighbourhood', 'YOUR NEIGHBOURHOOD')}</small>
              <strong>{city.split(',')[0]}</strong>
            </span>
            <ChevronDown size={13} />
          </button>

          <nav className="desktop-navigation" aria-label="Main navigation">
            {nav}
          </nav>

          <div className="header-actions">
            <button
              className="header-icon header-search"
              aria-label="Search Needora"
              onClick={() => (onOpenSearch ? onOpenSearch() : window.location.assign('/search'))}
            >
              <Search size={20} />
            </button>
            <Link href="/cart" className="header-icon" aria-label={count ? `Shopping bag, ${count} items` : 'Shopping bag'}>
              <ShoppingBag size={20} />
              {count > 0 && <span className="bag-count">{count}</span>}
            </Link>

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
            {!session && authLoaded && (
              <Link href="/login">
                Sign in to Needora <ArrowUpRight size={18} />
              </Link>
            )}
            {nav}
            <Link href="/events">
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
