'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Menu,
  X,
  MapPin,
  Search,
  ShoppingCart,
  User,
  Store,
  Wrench,
  Package,
  ShieldCheck,
  Check,
  ChevronDown,
  LogOut,
  ArrowRightLeft,
} from 'lucide-react';
import NeedoraLogo from '@/components/NeedoraLogo';
import PlacesAutocompleteInput, { type PlaceSelection } from '@/components/maps/PlacesAutocompleteInput';
import { describeGpsAccuracy, useBrowserGeolocation } from '@/hooks/useBrowserGeolocation';
import {
  CITIES_LIST,
  CustomerLocationState,
  DEFAULT_CITY,
  getStoredCity,
  getStoredCustomerLocation,
  persistCustomerLocation,
  setStoredCity,
} from '@/lib/preferences';
import type { UnifiedUserSession } from '@/lib/rbac';
import { logoutAllPortals, switchActivePortalRole } from '@/lib/auth/clientAuth';
import { useLanguage } from '@/context/LanguageContext';

interface HeaderProps {
  onOpenSearch?: () => void;
  onOpenAuth?: (mode: 'login' | 'signup') => void;
}

// Simplified clean top navigation (Dora AI removed from primary header per UX guidelines)
const NAV_LINKS = [
  { key: 'nav.home', label: 'Home', href: '/' },
  { key: 'nav.explore', label: 'Explore', href: '/explore' },
  { key: 'nav.shops', label: 'Shops', href: '/shops' },
  { key: 'nav.products', label: 'Products', href: '/products' },
  { key: 'nav.services', label: 'Services', href: '/services' },
  { key: 'nav.reels', label: 'Reels', href: '/videos' },
  { key: 'nav.events', label: 'Events', href: '/events' },
];

export default function Header({ onOpenSearch, onOpenAuth }: HeaderProps) {
  const pathname = usePathname();
  const { t } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedCity, setSelectedCity] = useState(DEFAULT_CITY);
  const [customerLoc, setCustomerLoc] = useState<CustomerLocationState | null>(null);
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [placeQuery, setPlaceQuery] = useState('');
  const [geoStatusNote, setGeoStatusNote] = useState<string | null>(null);
  const [session, setSession] = useState<UnifiedUserSession | null>(null);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const { detecting: detectingGps, error: gpsError, detectLocation, clearError } = useBrowserGeolocation();

  const loadSessionAndCart = async () => {
    try {
      const [sRes, cRes] = await Promise.all([
        fetch('/api/auth/session', { cache: 'no-store' }),
        fetch('/api/cart', { cache: 'no-store' }),
      ]);
      const sJson = await sRes.json();
      setSession(sJson.authenticated ? sJson.session : null);
      if (cRes.ok) {
        const cJson = await cRes.json();
        const items = Array.isArray(cJson.items) ? cJson.items : [];
        setCartCount(items.reduce((sum: number, i: any) => sum + (i.quantity || 1), 0));
      }
    } catch {
      // Keep clean default UI state
    }
  };

  useEffect(() => {
    setSelectedCity(getStoredCity());
    setCustomerLoc(getStoredCustomerLocation());
    loadSessionAndCart();

    // Hydrate saved customer profile location if signed in
    fetch('/api/customer/location', { cache: 'no-store' })
      .then((r) => r.json())
      .then((json) => {
        if (json?.authenticated && json?.location?.latitude != null && json?.location?.longitude != null) {
          const loaded: CustomerLocationState = {
            formattedAddress: json.location.formattedAddress || json.location.city,
            locality: json.location.locality || json.location.city || '',
            city: json.location.city || 'Vijayawada',
            state: json.location.state || 'Andhra Pradesh',
            country: json.location.country || 'India',
            postalCode: json.location.postalCode || '',
            latitude: Number(json.location.latitude),
            longitude: Number(json.location.longitude),
            accuracyMeters: json.location.accuracyMeters,
            source: 'saved',
            updatedAt: new Date().toISOString(),
          };
          setCustomerLoc(loaded);
          void persistCustomerLocation(loaded, false);
        }
      })
      .catch(() => {});

    const handleCityUpdate = (e: Event) => {
      const custom = e as CustomEvent<string>;
      setSelectedCity(custom.detail || getStoredCity());
    };
    const handleLocationUpdate = (e: Event) => {
      const custom = e as CustomEvent<CustomerLocationState>;
      if (custom.detail) setCustomerLoc(custom.detail);
    };
    const handleOpenLocation = () => setLocationModalOpen(true);
    const handleCartOrAuthUpdate = () => loadSessionAndCart();

    window.addEventListener('needora_city_change', handleCityUpdate);
    window.addEventListener('needora_location_change', handleLocationUpdate);
    window.addEventListener('needora_open_location_modal', handleOpenLocation);
    window.addEventListener('needora_storage_update', handleCartOrAuthUpdate);
    window.addEventListener('needora_cart_update', handleCartOrAuthUpdate);

    return () => {
      window.removeEventListener('needora_city_change', handleCityUpdate);
      window.removeEventListener('needora_location_change', handleLocationUpdate);
      window.removeEventListener('needora_open_location_modal', handleOpenLocation);
      window.removeEventListener('needora_storage_update', handleCartOrAuthUpdate);
      window.removeEventListener('needora_cart_update', handleCartOrAuthUpdate);
    };
  }, []);

  const handleSelectCity = async (city: string) => {
    setGeoStatusNote(null);
    clearError();
    try {
      const res = await fetch(`/api/maps/geocode?address=${encodeURIComponent(city)}`);
      const json = await res.json();
      const hit = json.results?.[0];
      if (hit?.latitude != null && hit?.longitude != null) {
        const next: CustomerLocationState = {
          formattedAddress: hit.formattedAddress || city,
          locality: hit.locality || city.split(',')[0].trim(),
          city: hit.city || city.split(',')[0].trim(),
          state: hit.state || '',
          country: hit.country || 'India',
          postalCode: hit.postalCode || '',
          latitude: hit.latitude,
          longitude: hit.longitude,
          source: 'manual',
          updatedAt: new Date().toISOString(),
        };
        setCustomerLoc(next);
        await persistCustomerLocation(next, true);
        setLocationModalOpen(false);
        return;
      }
    } catch {
      // Fallback to city preference only when Geocoding API unavailable
    }
    setSelectedCity(city);
    setStoredCity(city);
    setLocationModalOpen(false);
  };

  const handlePlaceChosen = async (place: PlaceSelection) => {
    setGeoStatusNote(null);
    clearError();
    const next: CustomerLocationState = {
      formattedAddress: place.formattedAddress,
      streetAddress: place.streetAddress,
      locality: place.locality,
      city: place.city || place.locality,
      state: place.state,
      country: place.country || 'India',
      postalCode: place.postalCode,
      latitude: place.latitude,
      longitude: place.longitude,
      source: 'places',
      updatedAt: new Date().toISOString(),
    };
    setCustomerLoc(next);
    await persistCustomerLocation(next, true);
    setPlaceQuery('');
    setLocationModalOpen(false);
  };

  const handleAutoDetectLocation = async () => {
    setGeoStatusNote(null);
    const gps = await detectLocation();
    if (!gps) return;

    let formattedAddress = `${gps.latitude.toFixed(5)}, ${gps.longitude.toFixed(5)}`;
    let locality = '';
    let city = '';
    let state = '';
    let country = 'India';
    let postalCode = '';

    try {
      const res = await fetch(`/api/maps/geocode?lat=${gps.latitude}&lng=${gps.longitude}`);
      const json = await res.json();
      const hit = json.results?.[0];
      if (hit) {
        formattedAddress = hit.formattedAddress || formattedAddress;
        locality = hit.locality || '';
        city = hit.city || '';
        state = hit.state || '';
        country = hit.country || 'India';
        postalCode = hit.postalCode || '';
      }
    } catch {
      // Keep raw coordinates if reverse geocode fails
    }

    const next: CustomerLocationState = {
      formattedAddress,
      locality,
      city: city || locality || 'Current GPS Area',
      state,
      country,
      postalCode,
      latitude: gps.latitude,
      longitude: gps.longitude,
      accuracyMeters: gps.accuracyMeters,
      source: 'gps',
      updatedAt: new Date().toISOString(),
    };
    setCustomerLoc(next);
    setGeoStatusNote(`${describeGpsAccuracy(gps.accuracyMeters).note} — ${formattedAddress}`);
    await persistCustomerLocation(next, true);
  };

  const handleLogout = async () => {
    setUserDropdownOpen(false);
    setSession(null);
    setCartCount(0);
    await logoutAllPortals('/');
  };

  const handlePortalSwitch = async (
    role: 'customer' | 'retailer_partner' | 'service_provider' | 'admin'
  ) => {
    setUserDropdownOpen(false);
    const res = await switchActivePortalRole(role);
    if (res.redirectTo) {
      window.location.href = res.redirectTo;
    }
  };

  const shortCity = selectedCity.split(',')[0];
  const isApprovedRetailer = session?.retailerStatus === 'approved';
  const isApprovedService = session?.serviceStatus === 'approved';

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-4">
            {/* Brand Logo */}
            <Link href="/" className="flex items-center shrink-0">
              <NeedoraLogo variant="light" size="md" />
            </Link>

            {/* Primary Navigation */}
            <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
              {NAV_LINKS.map((item) => {
                const isActive =
                  item.href === '/'
                    ? pathname === '/'
                    : pathname?.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      isActive
                        ? 'bg-navy-50 text-navy-900'
                        : 'text-slate-600 hover:text-navy-900 hover:bg-slate-50'
                    }`}
                  >
                    {t(item.key, item.label)}
                  </Link>
                );
              })}
            </nav>

            {/* Right Controls */}
            <div className="flex items-center gap-2 shrink-0">
              {/* Location Selector */}
              <button
                type="button"
                onClick={() => setLocationModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-navy-900 cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5 text-brand-500 shrink-0" />
                <span className="truncate max-w-[95px]">{shortCity}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {/* Search / Optional AI Drawer Trigger */}
              <button
                type="button"
                onClick={() => (onOpenSearch ? onOpenSearch() : (window.location.href = '/search'))}
                className="hidden sm:inline-flex w-9 h-9 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 items-center justify-center text-navy-800 cursor-pointer"
                aria-label="Search platform"
              >
                <Search className="w-4 h-4" />
              </button>

              {/* Shopping Cart */}
              <Link
                href="/cart"
                className="relative w-9 h-9 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 inline-flex items-center justify-center text-navy-800"
                aria-label="Shopping Cart"
              >
                <ShoppingCart className="w-4 h-4" />
                {cartCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[17px] h-[17px] px-1 rounded-full bg-brand-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {cartCount}
                  </span>
                )}
              </Link>

              {/* Account Dropdown */}
              {session ? (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setUserDropdownOpen((o) => !o)}
                    className="inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 cursor-pointer"
                  >
                    <span className="w-7 h-7 rounded-md bg-navy-900 text-white text-xs font-bold flex items-center justify-center">
                      {session.name.charAt(0).toUpperCase()}
                    </span>
                    <span className="hidden sm:inline text-xs font-semibold text-navy-900 max-w-[90px] truncate">
                      {session.name}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                  </button>

                  {userDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-slate-200 py-2 z-50 text-xs">
                      <div className="px-4 py-2 border-b border-slate-100">
                        <div className="font-bold text-navy-900 truncate">{session.name}</div>
                        <div className="text-[11px] text-slate-500 truncate">{session.email}</div>
                      </div>

                      <div className="py-1">
                        <Link
                          href="/profile"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2 px-4 py-2 text-navy-800 hover:bg-slate-50 font-medium"
                        >
                          <User className="w-3.5 h-3.5 text-slate-500" />
                          <span>{t('nav.yourAccount')}</span>
                        </Link>
                        <Link
                          href="/orders"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2 px-4 py-2 text-navy-800 hover:bg-slate-50 font-medium"
                        >
                          <Package className="w-3.5 h-3.5 text-slate-500" />
                          <span>{t('nav.orders')}</span>
                        </Link>
                      </div>

                      {/* Two Clearly Separated Partner Workflows / Dashboard Switchers */}
                      <div className="border-t border-slate-100 py-1.5">
                        <div className="px-4 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          {t('nav.partnerPrograms')}
                        </div>

                        {isApprovedRetailer ? (
                          <button
                            type="button"
                            onClick={() => handlePortalSwitch('retailer_partner')}
                            className="w-full flex items-center justify-between px-4 py-2 text-emerald-700 hover:bg-emerald-50 font-semibold cursor-pointer"
                          >
                            <span className="flex items-center gap-2">
                              <ArrowRightLeft className="w-3.5 h-3.5" />
                              <span>Switch to Retailer Dashboard</span>
                            </span>
                          </button>
                        ) : (
                          <Link
                            href="/partner/retailer"
                            onClick={() => setUserDropdownOpen(false)}
                            className="flex items-center justify-between px-4 py-2 text-navy-900 hover:bg-brand-50 font-semibold"
                          >
                            <span className="flex items-center gap-2">
                              <Store className="w-3.5 h-3.5 text-brand-500" />
                              <span>Become a Retailer Partner</span>
                            </span>
                            {session.retailerStatus === 'pending' && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand-50 text-brand-700">
                                Pending
                              </span>
                            )}
                          </Link>
                        )}

                        {isApprovedService ? (
                          <button
                            type="button"
                            onClick={() => handlePortalSwitch('service_provider')}
                            className="w-full flex items-center justify-between px-4 py-2 text-emerald-700 hover:bg-emerald-50 font-semibold cursor-pointer"
                          >
                            <span className="flex items-center gap-2">
                              <ArrowRightLeft className="w-3.5 h-3.5" />
                              <span>Switch to Service Dashboard</span>
                            </span>
                          </button>
                        ) : (
                          <Link
                            href="/merchant/onboard/service-provider"
                            onClick={() => setUserDropdownOpen(false)}
                            className="flex items-center justify-between px-4 py-2 text-navy-900 hover:bg-slate-50 font-semibold"
                          >
                            <span className="flex items-center gap-2">
                              <Wrench className="w-3.5 h-3.5 text-navy-700" />
                              <span>Become a Service Partner</span>
                            </span>
                            {session.serviceStatus === 'pending' && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand-50 text-brand-700">
                                Pending
                              </span>
                            )}
                          </Link>
                        )}
                      </div>

                      {session.roles.some((r) =>
                        ['super_admin', 'admin', 'moderator', 'content_manager', 'verification_manager'].includes(r)
                      ) && (
                        <div className="border-t border-slate-100 py-1">
                          <button
                            type="button"
                            onClick={() => handlePortalSwitch('admin')}
                            className="w-full flex items-center gap-2 px-4 py-2 text-navy-900 hover:bg-slate-50 font-semibold cursor-pointer"
                          >
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Admin Console (MFA)</span>
                          </button>
                        </div>
                      )}

                      <div className="border-t border-slate-100 pt-1">
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="w-full flex items-center gap-2 px-4 py-2 text-rose-600 hover:bg-rose-50 font-semibold cursor-pointer"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>{t('nav.signOut')}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => (onOpenAuth ? onOpenAuth('login') : (window.location.href = '/login'))}
                  className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  {t('nav.signIn')}
                </button>
              )}

              {/* Mobile Menu Toggle */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen((o) => !o)}
                className="lg:hidden p-2 rounded-lg border border-slate-200 text-navy-900 hover:bg-slate-50 cursor-pointer"
                aria-label="Toggle navigation"
              >
                {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-t border-slate-100 px-4 py-4 space-y-2">
            <div className="grid grid-cols-2 gap-1.5">
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2 rounded-lg text-xs font-semibold text-navy-900 hover:bg-slate-50"
                >
                  {t(item.key, item.label)}
                </Link>
              ))}
            </div>
            <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2">
              <Link
                href="/partner/retailer"
                onClick={() => setMobileMenuOpen(false)}
                className="text-center py-2 rounded-lg bg-brand-50 text-brand-700 text-xs font-semibold"
              >
                Become a Retailer Partner
              </Link>
              <Link
                href="/partner/service"
                onClick={() => setMobileMenuOpen(false)}
                className="text-center py-2 rounded-lg bg-slate-100 text-navy-900 text-xs font-semibold"
              >
                Become a Service Partner
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Google Places & High-Accuracy GPS Location Selector Modal */}
      {locationModalOpen && (
        <div className="fixed inset-0 z-50 bg-navy-950/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-navy-900 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-brand-500" />
                <span>Set Your Hyperlocal Delivery &amp; Service Location</span>
              </h3>
              <button
                type="button"
                onClick={() => setLocationModalOpen(false)}
                className="p-1 text-slate-400 hover:text-navy-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => void handleAutoDetectLocation()}
              disabled={detectingGps}
              className="w-full py-2.5 px-3 rounded-xl bg-navy-900 hover:bg-brand-600 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-60"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>{detectingGps ? 'Detecting high-accuracy GPS...' : 'Detect my location (GPS)'}</span>
            </button>

            {gpsError && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-900">
                {gpsError}
              </div>
            )}

            {geoStatusNote && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-900">
                {geoStatusNote}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold text-slate-600">
                Search locality, street or landmark (Google Places)
              </label>
              <PlacesAutocompleteInput
                value={placeQuery}
                onChange={setPlaceQuery}
                onSelectPlace={(p) => void handlePlaceChosen(p)}
                biasLat={customerLoc?.latitude}
                biasLng={customerLoc?.longitude}
                placeholder="Type locality, landmark or pincode..."
              />
            </div>

            {customerLoc?.latitude != null && customerLoc?.longitude != null && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-700">
                <p className="font-bold text-navy-900 truncate">{customerLoc.formattedAddress}</p>
                <p className="font-mono text-[10px] text-slate-500 mt-0.5">
                  GPS: {customerLoc.latitude.toFixed(5)}, {customerLoc.longitude.toFixed(5)}
                  {customerLoc.accuracyMeters !== undefined
                    ? ` · ${describeGpsAccuracy(customerLoc.accuracyMeters).note}`
                    : ''}
                </p>
              </div>
            )}

            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                Quick City Presets
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-44 overflow-y-auto">
                {CITIES_LIST.map((city) => {
                  const isSelected = selectedCity === city;
                  return (
                    <button
                      key={city}
                      type="button"
                      onClick={() => void handleSelectCity(city)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-between cursor-pointer ${
                        isSelected
                          ? 'bg-navy-50 text-navy-900 font-semibold border border-slate-200'
                          : 'hover:bg-slate-50 text-slate-700 border border-transparent'
                      }`}
                    >
                      <span className="truncate">{city}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-brand-500 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
