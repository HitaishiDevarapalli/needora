'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Menu,
  X,
  MapPin,
  Search,
  Bell,
  User,
  Check,
  Store,
  ShieldCheck,
  Sparkles,
  ChevronDown,
} from 'lucide-react';
import NeedoraLogo from '@/components/NeedoraLogo';
import { getCurrentUser, logoutUser, UserProfile } from '@/lib/storage';
import {
  CITIES_LIST,
  DEFAULT_CITY,
  getStoredCity,
  setStoredCity,
} from '@/lib/preferences';

interface HeaderProps {
  onOpenSearch?: () => void;
  onOpenAuth?: (mode: 'login' | 'signup') => void;
}

const NAV_LINKS = [
  { label: 'Home', href: '/' },
  { label: 'Explore', href: '/explore' },
  { label: 'Shops', href: '/shops' },
  { label: 'Products', href: '/products' },
  { label: 'Services', href: '/services' },
  { label: 'Reels', href: '/videos' },
  { label: 'Events', href: '/events' },
  { label: 'Dora AI', href: '/dora' },
];

export default function Header({ onOpenSearch, onOpenAuth }: HeaderProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedCity, setSelectedCity] = useState(DEFAULT_CITY);
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [detectingGps, setDetectingGps] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    setCurrentUser(getCurrentUser());
    setSelectedCity(getStoredCity());

    const handleUserUpdate = () => setCurrentUser(getCurrentUser());
    const handleCityUpdate = (e: Event) => {
      const custom = e as CustomEvent<string>;
      setSelectedCity(custom.detail || getStoredCity());
    };
    const handleOpenLocation = () => setLocationModalOpen(true);
    const handleScroll = () => setScrolled(window.scrollY > 12);

    window.addEventListener('needora_storage_update', handleUserUpdate);
    window.addEventListener('needora_city_change', handleCityUpdate);
    window.addEventListener('needora_open_location_modal', handleOpenLocation);
    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('needora_storage_update', handleUserUpdate);
      window.removeEventListener('needora_city_change', handleCityUpdate);
      window.removeEventListener('needora_open_location_modal', handleOpenLocation);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const handleSelectCity = (city: string) => {
    setSelectedCity(city);
    setStoredCity(city);
    setLocationModalOpen(false);
  };

  const handleAutoDetectLocation = () => {
    if (!navigator.geolocation) {
      handleSelectCity('Vijayawada, Andhra Pradesh');
      return;
    }
    setDetectingGps(true);
    navigator.geolocation.getCurrentPosition(
      () => {
        setDetectingGps(false);
        handleSelectCity('Vijayawada, Andhra Pradesh');
      },
      () => {
        setDetectingGps(false);
        handleSelectCity('Vijayawada, Andhra Pradesh');
      },
      { timeout: 3500 }
    );
  };

  const handleLogout = () => {
    logoutUser();
    setUserDropdownOpen(false);
    setCurrentUser(null);
  };

  const shortCity = selectedCity.split(',')[0];

  return (
    <>
      <header
        className={`sticky top-0 z-40 transition-all duration-300 ${
          scrolled
            ? 'bg-white/95 backdrop-blur-md shadow-[0_8px_28px_-10px_rgba(13,27,62,0.09)] border-b border-slate-100'
            : 'bg-white/90 backdrop-blur-sm border-b border-slate-100/80'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 lg:h-[72px] gap-3">
            {/* Left: Official Needora Logo */}
            <Link href="/" className="flex items-center shrink-0 group">
              <NeedoraLogo
                variant="light"
                size="md"
                className="group-hover:opacity-90 transition-opacity"
              />
            </Link>

            {/* Center: Single Clean Nav matching Reference */}
            <nav className="hidden xl:flex items-center gap-1" aria-label="Main navigation">
              {NAV_LINKS.map((item) => {
                const isActive =
                  item.href === '/'
                    ? pathname === '/'
                    : pathname?.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`px-3.5 py-2 rounded-full text-[13px] font-medium whitespace-nowrap transition-all inline-flex items-center gap-1 ${
                      isActive
                        ? 'bg-brand-50 text-brand-600 font-semibold shadow-[inset_0_0_0_1px_rgba(255,107,26,0.16)]'
                        : 'text-navy-800/85 hover:text-brand-600 hover:bg-brand-50/50'
                    }`}
                  >
                    {item.label === 'Dora AI' && (
                      <Sparkles className="w-3.5 h-3.5 text-brand-500" />
                    )}
                    <span>{item.label}</span>
                    {item.label === 'Explore' && (
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                    )}
                  </Link>
                );
              })}
            </nav>

            {/* Right Controls */}
            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
              {/* Location Pill */}
              <button
                type="button"
                onClick={() => setLocationModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-slate-50 hover:bg-brand-50/70 border border-slate-200/80 text-xs font-semibold text-navy-900 transition-colors cursor-pointer"
                aria-label="Select city location"
              >
                <MapPin className="w-3.5 h-3.5 text-brand-500 shrink-0" />
                <span className="truncate max-w-[90px] sm:max-w-[120px]">{shortCity}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {/* Quick Search Trigger */}
              <button
                type="button"
                onClick={() => (onOpenSearch ? onOpenSearch() : (window.location.href = '/search'))}
                className="hidden sm:flex w-9 h-9 rounded-full bg-slate-50 hover:bg-brand-50 border border-slate-200/80 items-center justify-center text-navy-800 transition-colors cursor-pointer"
                aria-label="Search or voice assistant"
              >
                <Search className="w-4 h-4" />
              </button>

              {/* Notifications */}
              <Link
                href="/notifications"
                className="hidden sm:flex relative w-9 h-9 rounded-full bg-slate-50 hover:bg-brand-50 border border-slate-200/80 items-center justify-center text-navy-800 transition-colors"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-brand-500 ring-2 ring-white" />
              </Link>

              {/* Sign In / Profile */}
              {currentUser ? (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                    className="flex items-center justify-center w-9 h-9 rounded-full bg-navy-900 text-white text-xs font-bold shadow-sm hover:bg-brand-600 transition-colors cursor-pointer"
                    aria-label="Account menu"
                  >
                    {currentUser.name.charAt(0).toUpperCase()}
                  </button>

                  {userDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-52 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50">
                      <div className="px-4 py-2 border-b border-slate-100">
                        <div className="text-xs font-bold text-navy-900 truncate">
                          {currentUser.name}
                        </div>
                        <div className="text-[11px] text-slate-500 capitalize">
                          {currentUser.role} Account
                        </div>
                      </div>
                      <Link
                        href="/profile"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-navy-800 hover:bg-brand-50"
                      >
                        <User className="w-3.5 h-3.5 text-brand-500" />
                        <span>My Profile</span>
                      </Link>
                      <Link
                        href="/merchant"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-navy-800 hover:bg-brand-50"
                      >
                        <Store className="w-3.5 h-3.5 text-brand-500" />
                        <span>Merchant Portal</span>
                      </Link>
                      {currentUser.role === 'admin' && (
                        <Link
                          href="/admin"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-navy-800 hover:bg-brand-50"
                        >
                          <ShieldCheck className="w-3.5 h-3.5 text-brand-500" />
                          <span>Admin Console</span>
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full text-left px-4 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        Sign Out
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => (onOpenAuth ? onOpenAuth('login') : (window.location.href = '/login'))}
                  className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-full bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold shadow-sm transition-all cursor-pointer"
                >
                  Sign In
                </button>
              )}

              {/* Mobile / Tablet Hamburger */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="xl:hidden p-2 rounded-full bg-slate-50 border border-slate-200/80 text-navy-900 hover:bg-brand-50 transition-colors cursor-pointer"
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Tablet & Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="xl:hidden bg-white border-t border-slate-100 shadow-xl px-4 py-4 space-y-2">
            <div className="grid grid-cols-2 gap-1.5">
              {NAV_LINKS.map((item) => {
                const isActive =
                  item.href === '/'
                    ? pathname === '/'
                    : pathname?.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-brand-50 text-brand-600 font-semibold'
                        : 'text-navy-800 hover:bg-slate-50'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>

            <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-2">
              <Link
                href="/listing"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 text-center py-2.5 rounded-xl bg-brand-50 text-brand-600 text-xs font-semibold"
              >
                Become a Partner
              </Link>
              <Link
                href="/merchant"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 text-center py-2.5 rounded-xl bg-slate-100 text-navy-900 text-xs font-semibold"
              >
                Merchant Portal
              </Link>
              {!currentUser && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    if (onOpenAuth) onOpenAuth('login');
                    else window.location.href = '/login';
                  }}
                  className="w-full py-2.5 rounded-xl bg-navy-900 text-white text-xs font-semibold cursor-pointer"
                >
                  Sign In
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* City Selection Modal */}
      {locationModalOpen && (
        <div className="fixed inset-0 z-50 bg-navy-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-slate-100 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-display font-bold text-navy-900 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-brand-500" />
                <span>Select Your Neighborhood</span>
              </h3>
              <button
                type="button"
                onClick={() => setLocationModalOpen(false)}
                className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100 hover:text-navy-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleAutoDetectLocation}
              disabled={detectingGps}
              className="w-full mb-4 py-2.5 px-3 rounded-2xl bg-brand-50 hover:bg-brand-100 border border-brand-200 text-brand-700 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>{detectingGps ? 'Detecting GPS location...' : 'Auto-detect my city'}</span>
            </button>

            <div className="grid grid-cols-1 gap-1.5 max-h-60 overflow-y-auto pr-1">
              {CITIES_LIST.map((city) => {
                const isSelected = selectedCity === city;
                return (
                  <button
                    key={city}
                    type="button"
                    onClick={() => handleSelectCity(city)}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-medium flex items-center justify-between transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-brand-50 text-brand-700 border border-brand-200 font-semibold'
                        : 'hover:bg-slate-50 text-navy-800 border border-transparent'
                    }`}
                  >
                    <span>{city}</span>
                    {isSelected && <Check className="w-4 h-4 text-brand-500" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
