'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ChevronDown,
  Menu,
  X,
  MapPin,
  User,
  ShieldCheck,
  Store,
  Compass,
  Check,
  Megaphone,
  MessageSquare,
  Globe,
  PlusCircle,
} from 'lucide-react';
import { CATEGORIES } from '@/data/mockData';
import { getCurrentUser, logoutUser, UserProfile } from '@/lib/storage';
import {
  CITIES_LIST,
  DEFAULT_CITY,
  DEFAULT_LANGUAGE,
  SupportedLanguage,
  getStoredCity,
  setStoredCity,
  getStoredLanguage,
  setStoredLanguage,
} from '@/lib/preferences';

interface HeaderProps {
  onOpenSearch?: () => void;
  onOpenAuth?: (mode: 'login' | 'signup') => void;
}

export default function Header({ onOpenAuth }: HeaderProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [categoriesDropdown, setCategoriesDropdown] = useState(false);
  const [businessDropdown, setBusinessDropdown] = useState(false);
  const [selectedCity, setSelectedCity] = useState(DEFAULT_CITY);
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [detectingGps, setDetectingGps] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState<SupportedLanguage>(DEFAULT_LANGUAGE);
  const [langDropdownOpen, setLangDropdownOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  const langRef = useRef<HTMLDivElement>(null);
  const businessRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setCurrentUser(getCurrentUser());
    setSelectedCity(getStoredCity());
    setSelectedLanguage(getStoredLanguage());

    const handleUserUpdate = () => setCurrentUser(getCurrentUser());
    const handleCityUpdate = (e: Event) => {
      const custom = e as CustomEvent<string>;
      setSelectedCity(custom.detail || getStoredCity());
    };
    const handleLangUpdate = (e: Event) => {
      const custom = e as CustomEvent<SupportedLanguage>;
      setSelectedLanguage(custom.detail || getStoredLanguage());
    };
    const handleOpenLocation = () => setLocationModalOpen(true);

    window.addEventListener('needora_storage_update', handleUserUpdate);
    window.addEventListener('needora_city_change', handleCityUpdate);
    window.addEventListener('needora_language_change', handleLangUpdate);
    window.addEventListener('needora_open_location_modal', handleOpenLocation);

    return () => {
      window.removeEventListener('needora_storage_update', handleUserUpdate);
      window.removeEventListener('needora_city_change', handleCityUpdate);
      window.removeEventListener('needora_language_change', handleLangUpdate);
      window.removeEventListener('needora_open_location_modal', handleOpenLocation);
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangDropdownOpen(false);
      }
      if (businessRef.current && !businessRef.current.contains(e.target as Node)) {
        setBusinessDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleCitySelect = (city: string) => {
    setSelectedCity(city);
    setStoredCity(city);
    setLocationModalOpen(false);
  };

  const handleLanguageSelect = (lang: SupportedLanguage) => {
    setSelectedLanguage(lang);
    setStoredLanguage(lang);
    setLangDropdownOpen(false);
  };

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      handleCitySelect('Indiranagar, Bengaluru');
      return;
    }
    setDetectingGps(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        handleCitySelect(`GPS (${latitude.toFixed(2)}°N, ${longitude.toFixed(2)}°E)`);
        setDetectingGps(false);
      },
      () => {
        handleCitySelect('Indiranagar, Bengaluru');
        setDetectingGps(false);
      },
      { timeout: 8000 }
    );
  };

  const navLinkClass = (active: boolean) =>
    `px-2.5 py-1.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
      active
        ? 'text-brand-700 bg-brand-50 font-semibold'
        : 'text-slate-700 hover:text-brand-600 hover:bg-slate-50'
    }`;

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 md:h-20 gap-4">
            {/* Left: Logo + Location Picker */}
            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
              <Link href="/" className="flex items-center gap-2.5 group shrink-0">
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-brand-600 flex items-center justify-center shadow-sm group-hover:bg-brand-700 transition-colors">
                  <span className="text-white font-bold text-lg sm:text-xl tracking-tight">N</span>
                </div>
                <span className="text-xl font-bold text-slate-900 tracking-tight leading-none group-hover:text-brand-700 transition-colors">
                  Needora
                </span>
              </Link>

              <button
                type="button"
                onClick={() => setLocationModalOpen(true)}
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700 hover:border-brand-400 hover:bg-brand-50/40 transition-colors cursor-pointer shrink-0"
                title="Change your city or neighborhood"
              >
                <MapPin className="w-3.5 h-3.5 text-brand-600 shrink-0" />
                <span className="truncate max-w-[140px]">{selectedCity}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </button>
            </div>

            {/* Center: Clean Primary Navigation */}
            <nav className="hidden lg:flex items-center gap-2">
              <Link href="/" className={navLinkClass(pathname === '/')}>
                Home
              </Link>

              <Link href="/explore" className={navLinkClass(pathname.startsWith('/explore'))}>
                Explore
              </Link>

              {/* Categories Dropdown */}
              <div
                className="relative"
                onMouseEnter={() => setCategoriesDropdown(true)}
                onMouseLeave={() => setCategoriesDropdown(false)}
              >
                <Link
                  href="/categories"
                  className={`flex items-center gap-1 ${navLinkClass(pathname.startsWith('/categories'))}`}
                >
                  <span>Categories</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-150 ${
                      categoriesDropdown ? 'rotate-180 text-brand-600' : 'text-slate-400'
                    }`}
                  />
                </Link>

                {categoriesDropdown && (
                  <div className="absolute top-full left-0 w-[440px] bg-white rounded-2xl shadow-xl border border-slate-200 p-4 grid grid-cols-2 gap-2 z-50">
                    {CATEGORIES.slice(0, 8).map((cat) => (
                      <Link
                        key={cat.id}
                        href={`/categories/${cat.slug}`}
                        className="flex items-center gap-3 p-2 rounded-xl hover:bg-slate-50 transition-colors"
                      >
                        <span
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0"
                          style={{ backgroundColor: cat.bgColor, color: cat.color }}
                        >
                          {cat.name.slice(0, 2)}
                        </span>
                        <span className="text-xs font-semibold text-slate-800 truncate">
                          {cat.name}
                        </span>
                      </Link>
                    ))}
                    <div className="col-span-2 pt-2 border-t border-slate-100 text-center">
                      <Link
                        href="/categories"
                        className="text-xs font-semibold text-brand-600 hover:underline"
                      >
                        View all categories →
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              <Link
                href="/my-enquiries"
                className={navLinkClass(pathname.startsWith('/my-enquiries'))}
              >
                My Enquiries
              </Link>

              {/* For Business Dropdown */}
              <div
                ref={businessRef}
                className="relative"
                onMouseEnter={() => setBusinessDropdown(true)}
                onMouseLeave={() => setBusinessDropdown(false)}
              >
                <button
                  type="button"
                  onClick={() => setBusinessDropdown(!businessDropdown)}
                  className={`flex items-center gap-1 ${navLinkClass(
                    pathname.startsWith('/listing') ||
                      pathname.startsWith('/advertise') ||
                      pathname.startsWith('/merchant')
                  )}`}
                >
                  <span>For Business</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-150 ${
                      businessDropdown ? 'rotate-180 text-brand-600' : 'text-slate-400'
                    }`}
                  />
                </button>

                {businessDropdown && (
                  <div className="absolute top-full left-0 w-56 bg-white rounded-2xl shadow-xl border border-slate-200 p-2 z-50">
                    <Link
                      href="/listing"
                      onClick={() => setBusinessDropdown(false)}
                      className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-brand-50 hover:text-brand-700 transition-colors"
                    >
                      <PlusCircle className="w-4 h-4 text-brand-600 shrink-0" />
                      <span>Free Listing</span>
                    </Link>
                    <Link
                      href="/advertise"
                      onClick={() => setBusinessDropdown(false)}
                      className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-brand-50 hover:text-brand-700 transition-colors"
                    >
                      <Megaphone className="w-4 h-4 text-accent-600 shrink-0" />
                      <span>Advertise</span>
                    </Link>
                    <Link
                      href="/merchant"
                      onClick={() => setBusinessDropdown(false)}
                      className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-brand-50 hover:text-brand-700 transition-colors"
                    >
                      <Store className="w-4 h-4 text-slate-600 shrink-0" />
                      <span>Merchant Portal</span>
                    </Link>
                  </div>
                )}
              </div>
            </nav>

            {/* Right: Globe Icon + Login / Sign Up */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              {/* Compact Language Globe Icon */}
              <div ref={langRef} className="relative">
                <button
                  type="button"
                  onClick={() => setLangDropdownOpen(!langDropdownOpen)}
                  className="w-9 h-9 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 hover:border-brand-300 text-slate-600 hover:text-brand-600 flex items-center justify-center transition-colors cursor-pointer"
                  title={`Language: ${selectedLanguage}`}
                  aria-label="Select Language"
                >
                  <Globe className="w-4 h-4" />
                </button>

                {langDropdownOpen && (
                  <div className="absolute right-0 top-full mt-2 w-36 bg-white rounded-2xl shadow-xl border border-slate-200 py-1.5 z-50">
                    {(['English', 'తెలుగు', 'हिंदी'] as const).map((lang) => (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => handleLanguageSelect(lang)}
                        className={`w-full text-left px-3.5 py-2 text-xs font-medium flex items-center justify-between hover:bg-slate-50 cursor-pointer ${
                          selectedLanguage === lang
                            ? 'text-brand-700 font-semibold bg-brand-50/70'
                            : 'text-slate-700'
                        }`}
                      >
                        <span>{lang}</span>
                        {selectedLanguage === lang && (
                          <Check className="w-3.5 h-3.5 text-brand-600" />
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Auth Buttons or User Pill */}
              {currentUser ? (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                    className="flex items-center gap-2 p-1 pr-3 rounded-full border border-slate-200 hover:border-brand-400 bg-white hover:bg-slate-50 transition-all cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-full bg-brand-600 text-white font-bold text-xs flex items-center justify-center">
                      {currentUser.name ? currentUser.name.slice(0, 1).toUpperCase() : 'U'}
                    </div>
                    <span className="hidden sm:inline text-xs font-semibold text-slate-800 truncate max-w-[100px]">
                      {currentUser.name || 'Account'}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                  </button>

                  {userDropdownOpen && (
                    <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-200 p-2 z-50">
                      <div className="px-3 py-2 border-b border-slate-100 mb-1">
                        <p className="text-xs font-bold text-slate-900 truncate">{currentUser.name}</p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {currentUser.email || currentUser.phone}
                        </p>
                      </div>

                      <Link
                        href="/profile"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-brand-700"
                      >
                        <User className="w-4 h-4 text-slate-500" />
                        <span>My Profile</span>
                      </Link>
                      <Link
                        href="/my-enquiries"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-brand-700"
                      >
                        <MessageSquare className="w-4 h-4 text-brand-600" />
                        <span>My Enquiries</span>
                      </Link>
                      {currentUser.role === 'merchant' && (
                        <Link
                          href="/merchant"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-brand-700"
                        >
                          <Store className="w-4 h-4 text-accent-600" />
                          <span>Merchant Portal</span>
                        </Link>
                      )}
                      {currentUser.role === 'admin' && (
                        <Link
                          href="/admin"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-brand-700"
                        >
                          <ShieldCheck className="w-4 h-4 text-brand-600" />
                          <span>Admin Console</span>
                        </Link>
                      )}

                      <div className="pt-1 mt-1 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => {
                            logoutUser();
                            setUserDropdownOpen(false);
                          }}
                          className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          Sign Out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="hidden sm:flex items-center gap-2">
                  <Link
                    href="/login"
                    onClick={(e) => {
                      if (onOpenAuth) {
                        e.preventDefault();
                        onOpenAuth('login');
                      }
                    }}
                    className="px-4 py-2 text-sm font-semibold text-slate-700 hover:text-brand-700 border border-slate-200 hover:border-brand-300 rounded-xl transition-colors bg-white"
                  >
                    Login
                  </Link>
                  <Link
                    href="/signup"
                    onClick={(e) => {
                      if (onOpenAuth) {
                        e.preventDefault();
                        onOpenAuth('signup');
                      }
                    }}
                    className="px-4 py-2 text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-xl shadow-sm transition-colors"
                  >
                    Sign Up
                  </Link>
                </div>
              )}

              {/* Mobile Menu Toggle */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-2 text-slate-700 hover:text-brand-600 rounded-lg border border-slate-200 bg-white"
                aria-label="Toggle Menu"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-b border-slate-200 px-4 py-4 space-y-4 shadow-lg">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setLocationModalOpen(true);
              }}
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-left"
            >
              <span className="flex items-center gap-2 text-xs font-medium text-slate-600">
                <MapPin className="w-4 h-4 text-brand-600" />
                Location
              </span>
              <span className="text-xs font-semibold text-brand-700 truncate max-w-[180px]">
                {selectedCity}
              </span>
            </button>

            <div className="flex flex-col space-y-1 text-sm font-medium text-slate-800">
              <Link
                href="/"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 px-3 rounded-xl hover:bg-slate-50 text-brand-700 font-semibold"
              >
                Home
              </Link>
              <Link
                href="/explore"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 px-3 rounded-xl hover:bg-slate-50"
              >
                Explore
              </Link>
              <Link
                href="/categories"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 px-3 rounded-xl hover:bg-slate-50"
              >
                Categories
              </Link>
              <Link
                href="/my-enquiries"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 px-3 rounded-xl hover:bg-slate-50 flex items-center justify-between"
              >
                <span>My Enquiries</span>
                <span className="text-[11px] font-semibold text-accent-700 bg-accent-50 px-2 py-0.5 rounded-full">
                  Active
                </span>
              </Link>

              <div className="pt-2 pb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                For Business
              </div>
              <Link
                href="/listing"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 px-3 rounded-xl hover:bg-brand-50 text-brand-700 font-semibold"
              >
                Free Listing
              </Link>
              <Link
                href="/advertise"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 px-3 rounded-xl hover:bg-slate-50"
              >
                Advertise
              </Link>
              <Link
                href="/merchant"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 px-3 rounded-xl hover:bg-slate-50"
              >
                Merchant Portal
              </Link>
            </div>

            {!currentUser && (
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                <Link
                  href="/login"
                  onClick={(e) => {
                    setMobileMenuOpen(false);
                    if (onOpenAuth) {
                      e.preventDefault();
                      onOpenAuth('login');
                    }
                  }}
                  className="py-2.5 text-center text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl"
                >
                  Login
                </Link>
                <Link
                  href="/signup"
                  onClick={(e) => {
                    setMobileMenuOpen(false);
                    if (onOpenAuth) {
                      e.preventDefault();
                      onOpenAuth('signup');
                    }
                  }}
                  className="py-2.5 text-center text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-xl"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Location Selection Modal */}
      {locationModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs cursor-pointer"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLocationModalOpen(false);
          }}
        >
          <div
            className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden cursor-default"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <MapPin className="w-5 h-5 text-brand-600" />
                <h3 className="font-bold text-slate-900 text-base">Choose Your Area</h3>
              </div>
              <button
                type="button"
                aria-label="Close location modal"
                onClick={() => setLocationModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-full cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              <button
                type="button"
                onClick={handleDetectLocation}
                disabled={detectingGps}
                className="w-full py-3 px-4 bg-brand-50 hover:bg-brand-100 border border-brand-200 rounded-xl flex items-center justify-center gap-2.5 text-brand-700 font-semibold text-sm transition-colors cursor-pointer"
              >
                <Compass className={`w-4 h-4 text-brand-600 ${detectingGps ? 'animate-spin' : ''}`} />
                <span>
                  {detectingGps ? 'Detecting GPS location...' : 'Use Current GPS Location'}
                </span>
              </button>

              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 pt-1">
                Popular Neighborhoods
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {CITIES_LIST.map((city) => (
                  <button
                    key={city}
                    type="button"
                    onClick={() => handleCitySelect(city)}
                    className={`p-3 rounded-xl border text-left text-xs font-medium transition-colors cursor-pointer ${
                      selectedCity === city
                        ? 'border-brand-600 bg-brand-50 text-brand-700 font-semibold'
                        : 'border-slate-200 hover:border-brand-300 text-slate-700'
                    }`}
                  >
                    {city}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
