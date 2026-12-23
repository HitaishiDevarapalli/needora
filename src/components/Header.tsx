"use client";
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MapPin, ChevronDown, ArrowUpRight, ArrowRight, Search, ShoppingBag, Menu, X, User, LogOut, Store, Wrench, ShieldCheck, LocateFixed, Check, Heart } from 'lucide-react';
import NeedoraLogo from '@/components/NeedoraLogo';
import PlacesAutocompleteInput, { type PlaceSelection } from '@/components/maps/PlacesAutocompleteInput';
import { checkResponseForMapsQuota } from '@/components/maps/MapsQuotaBanner';
import { DEFAULT_CITY, getStoredCity, setStoredCity } from '@/lib/preferences';
import { clearCachedAccount } from '@/lib/storage';
import { getClientAuthSession, getSnapshotSession, invalidateClientSessionCache } from '@/lib/auth/clientSessionCache';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser';
import type { UnifiedUserSession } from '@/lib/rbac';
import { useLanguage } from '@/context/LanguageContext';

const SESSION_SNAP_KEY = 'needora_header_session_v1';

const links = [
  { key: 'nav.shops', label: 'Retailers', href: '/shops' },
  { key: 'nav.products', label: 'Products', href: '/products' },
  { key: 'nav.services', label: 'Services', href: '/services' },
  { key: 'nav.productReels', label: 'Product Reels', href: '/reels?type=product' },
  { key: 'nav.serviceReels', label: 'Service Reels', href: '/reels?type=service' },
];

const cities = [
  'Nidamanuru, Andhra Pradesh',
  'Vijayawada, Andhra Pradesh',
  'Ramavarapadu, Andhra Pradesh',
  'Benz Circle, Vijayawada',
  'Patamata, Vijayawada',
  'Labbipet, Vijayawada',
];

export default function Header({
  onOpenSearch,
}: {
  onOpenSearch?: () => void;
  onOpenAuth?: (mode: 'login' | 'signup') => void;
}) {
  const pathname = usePathname();
  const isHome = pathname === '/';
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
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const snap = getSnapshotSession();
    if (snap) {
      setSession(snap);
      setAuthLoaded(true);
    }
  }, []);

  const load = useCallback(async (force = false) => {
    try {
      const data = await getClientAuthSession(force);
      if (data.authenticated && data.session) {
        setSession(data.session);
      } else {
        setSession(null);
        setCount(0);
      }
    } catch {
      // Keep cached UI session if transient network glitch
    } finally {
      setAuthLoaded(true);
    }
  }, []);

  useEffect(() => {
    setCity(getStoredCity());
    void load(false);
    const cityUpdate = () => setCity(getStoredCity());
    const refresh = () => {
      invalidateClientSessionCache();
      void load(true);
    };
    const refreshLight = () => void load(false);
    window.addEventListener('needora_city_change', cityUpdate);
    window.addEventListener('needora_storage_update', refreshLight);
    window.addEventListener('needora_auth_update', refresh);
    window.addEventListener('needora_cart_update', refreshLight);
    const close = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setAccount(false);
    };
    document.addEventListener('pointerdown', close);
    return () => {
      window.removeEventListener('needora_city_change', cityUpdate);
      window.removeEventListener('needora_storage_update', refreshLight);
      window.removeEventListener('needora_auth_update', refresh);
      window.removeEventListener('needora_cart_update', refreshLight);
      document.removeEventListener('pointerdown', close);
    };
  }, [load]);

  useEffect(() => {
    setMenu(false);
    setAccount(false);
  }, [pathname]);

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

  const nav = [
    ['Home', '/'], ['Discover', '/explore'], ['Products', '/products'], ['Services', '/services'], ['Reels', '/reels']
  ].map(([label, href]) => (
    <Link key={href} href={href} aria-current={pathname === href ? 'page' : undefined}>{label}</Link>
  ));

  return (
    <>
      <header className={`premium-header${isHome ? ' home-header' : ''}`}>
        <div className="premium-container header-main">
          <Link href="/" aria-label="Needora home" className="brand-link">
            <NeedoraLogo size="lg" />
          </Link>
          <button className="header-location" onClick={() => setLocation(true)} aria-haspopup="dialog">
            <MapPin size={16} style={{ color: 'var(--nd-gold)' }} />
            <span>
              <strong className="text-[#0B1830]">{city.split(',')[0]}</strong>
            </span>
            <ChevronDown size={13} className="text-[#0B1830]" />
          </button>

          <nav className="desktop-navigation" aria-label="Main navigation">
            {nav}
          </nav>

          <div className="header-actions">
            <button
              className="header-icon header-search"
              aria-label="Search Needora"
              title="Search"
              onClick={() => (onOpenSearch ? onOpenSearch() : window.location.assign('/search'))}
            >
              <Search size={19} />
            </button>
            {(session || isHome) && (
              <Link
                href="/saved"
                className="header-icon hover:!bg-[#EAF3FF]/40 !text-[#0B1830]"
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
            ) : isHome ? (
              <Link className="home-header-profile" href="/login" aria-label="Sign in or open your account">
                H
              </Link>
            ) : !authLoaded ? (
              <Link className="header-sign-in opacity-80" href={`/login?next=${encodeURIComponent(pathname || '/')}`}>
                <User size={16} /> {t('nav.signIn', 'Sign in')}
              </Link>
            ) : (
              <Link className="header-sign-in" href={`/login?next=${encodeURIComponent(pathname || '/')}`}>
                <User size={16} /> {t('nav.signIn', 'Sign in')}
              </Link>
            )}

            {isHome && (
              <Link href="/profile/become-merchant" className="home-header-business">
                List Your Business <ArrowRight size={15} />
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
            <Link href="/explore">Discover <ArrowUpRight size={18} /></Link>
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
            <button onClick={()=>{setMenu(false); window.dispatchEvent(new CustomEvent("needora_open_dora"))}}>Ask Dora AI</button>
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
