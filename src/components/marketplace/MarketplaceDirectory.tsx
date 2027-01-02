"use client";
import { useSubcategories } from '@/hooks/useSubcategories';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Search,
  ArrowRight,
  ArrowUpRight,
  Compass,
  SlidersHorizontal,
  X,
  MapPin,
  Map as MapIcon,
  LayoutGrid,
  Columns2,
  Award,
  Check,
  Clock,
  Sparkles,
} from 'lucide-react';
import { noteTaste, topicsIn } from '@/lib/reelTaste';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import GoogleMapsView, { type MapMarkerItem } from '@/components/maps/GoogleMapsView';
import { DISCOVERY_CATEGORIES } from '@/lib/catalog/taxonomy';
import { groupCategories, groupKey, inCategory } from '@/lib/catalog/categoryGroups';
import { subcategoriesOf } from '@/lib/catalog/subcategories';
import CategoryBar from './CategoryBar';
import SubcategoryRow from './SubcategoryRow';
import ListingCard, { ListingKind } from './ListingCard';
import { useMarketplace } from './useMarketplace';

type Kind = ListingKind | 'all';

const titles = {
  all: 'Shops, products and services near you',
  shops: 'Shops near you',
  products: 'Products from nearby shops',
  services: 'Services near you',
};

export default function MarketplaceDirectory({
  kind = 'all',
  categoryName = 'all',
  subcategory = '',
  title,
  initialGoldBadgeOnly = false,
}: {
  kind?: Kind;
  categoryName?: string;
  subcategory?: string;
  title?: string;
  initialGoldBadgeOnly?: boolean;
}) {
  const { data, loading, error, refresh } = useMarketplace();
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('');
  const [category, setCategory] = useState(categoryName === 'all' ? '' : categoryName);
  const [type, setType] = useState(subcategory);
  const [goldBadgeOnly, setGoldBadgeOnly] = useState(initialGoldBadgeOnly);
  const [minPrice, setMinPrice] = useState('');
  const [maxPriceFilter, setMaxPriceFilter] = useState('');
  const priced = Boolean(minPrice || maxPriceFilter);
  const [sort, setSort] = useState('recommended');
  const [filters, setFilters] = useState(false);
  const [active, setActive] = useState<Kind>(kind);
  const [viewMode, setViewMode] = useState<'list' | 'split' | 'map'>('list');
  const [mapMarkers, setMapMarkers] = useState<MapMarkerItem[]>([]);
  const [mapLoading, setMapLoading] = useState(false);
  const [userPos, setUserPos] = useState<{ latitude: number; longitude: number; label?: string } | null>(null);
  const [focusedLocation, setFocusedLocation] = useState<{ latitude: number; longitude: number; address?: string; city?: string } | null>(null);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [remoteSuggestions, setRemoteSuggestions] = useState<string[]>([]);
  const [searchFocused, setSearchFocused] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('needora_recent_searches') || '[]');
      if (Array.isArray(saved)) setRecentSearches(saved.slice(0, 6));
    } catch {
      // ignore storage failure
    }
    const onOutside = (ev: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(ev.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('pointerdown', onOutside);
    return () => document.removeEventListener('pointerdown', onOutside);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(query)}&kind=${active}&limit=8`, {
        signal: controller.signal,
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((json) => {
          if (json && Array.isArray(json.suggestions)) {
            setRemoteSuggestions(json.suggestions);
          }
        })
        .catch(() => {});
    }, 180);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, active]);

  // Looking for salons here brings more salon reels too.
  useEffect(() => {
    const looking = query || category;
    if (looking.trim().length < 2) return;
    const timer = setTimeout(() => noteTaste(topicsIn(looking), 3), 1500);
    return () => clearTimeout(timer);
  }, [query, category]);

  useEffect(() => {
    if (viewMode === 'list') return;
    let cancelled = false;
    setMapLoading(true);
    const loadNearby = async (lat: number, lng: number) => {
      try {
        const res = await fetch(`/api/maps/nearby?lat=${lat}&lng=${lng}&radiusKm=35`, { cache: 'no-store' });
        const json = await res.json();
        if (!cancelled && Array.isArray(json.items)) {
          setMapMarkers(
            json.items.map((it: any) => ({
              id: it.id,
              name: it.name,
              category: it.category || 'Local Partner',
              address: it.address || it.locality || '',
              city: it.city || 'Nidamanuru',
              latitude: Number(it.latitude),
              longitude: Number(it.longitude),
              distanceKm: Number(it.distanceKm),
              href: it.href,
              businessType: it.merchantKind,
              verified: Boolean(it.verified),
            }))
          );
        }
      } finally {
        if (!cancelled) setMapLoading(false);
      }
    };

    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = { latitude: pos.coords.latitude, longitude: pos.coords.longitude, label: 'Your Current Location' };
          if (!cancelled) setUserPos(coords);
          void loadNearby(coords.latitude, coords.longitude);
        },
        () => void loadNearby(16.4326, 80.6542),
        { timeout: 4000 }
      );
    } else {
      void loadNearby(16.4326, 80.6542);
    }
    return () => {
      cancelled = true;
    };
  }, [viewMode]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setQuery(params.get('q') || '');
    setCity(params.get('city') || '');
    setCategory(params.get('category') || (categoryName === 'all' ? '' : categoryName));
    setType(params.get('type') || subcategory);
    if (params.get('gold') === '1' || params.get('verified') === '1') {
      setGoldBadgeOnly(true);
    }
  }, [categoryName, subcategory]);

  const toggleGoldBadge = () => {
    setGoldBadgeOnly((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        const url = new URL(window.location.href);
        if (next) url.searchParams.set('gold', '1');
        else url.searchParams.delete('gold');
        window.history.replaceState(null, '', url);
      }
      return next;
    });
  };

  const chosenName = data.categories.find((row) => row.slug === category)?.name || category;
  const { saved } = useSubcategories();
  const types = useMemo(() => subcategoriesOf(chosenName, saved), [chosenName, saved]);
  const chosenType = types.find((row) => row.slug === type);
  const chooseCategory = (name: string) => {
    setCategory(name);
    setType('');
  };
  const chooseType = (slug: string) => {
    setType(slug);
    const url = new URL(window.location.href);
    if (slug) url.searchParams.set('type', slug);
    else url.searchParams.delete('type');
    window.history.replaceState(null, '', url);
  };

  const rows = useMemo(() => {
    const list = (['shops', 'products', 'services'] as const)
      .filter((type) => active === 'all' || type === active)
      .flatMap((type) => data[type].map((item) => ({ kind: type, item })));

    const filtered = list.filter(({ item }) => {
      const text = [item.name, item.description, item.category, item.shopName, item.providerName, ...(item.skills || [])]
        .join(' ')
        .toLowerCase();
      const location = String(item.city || item.shopCity || '').toLowerCase();
      const catOk = inCategory(chosenName, item.category);
      const chose = (row: any) => String(row.subcategory || '').toLowerCase() === chosenType?.name.toLowerCase();
      const typeOk = !chosenType || chosenType.words.test(text) || chose(item) || data.products.some((row) => row.shopId === item.id && chose(row));
      const cityOk = !city || location.includes(city.trim().toLowerCase());
      const goldOk = !goldBadgeOnly || Boolean(item.verified || item.goldBadge);
      const itemPrice = Number(item.price ?? item.priceRange);
      // Shops have no price of their own, so a price leaves them in only on the shops page.
      const priceOk = !priced || (active === 'shops' && !(itemPrice > 0))
        || (itemPrice > 0 && itemPrice >= (Number(minPrice) || 0) && itemPrice <= (Number(maxPriceFilter) || Infinity));
      return (
        (!query || query.toLowerCase().split(/\s+/).every((word) => text.includes(word))) &&
        cityOk &&
        catOk &&
        typeOk &&
        goldOk &&
        priceOk
      );
    });

    if (sort === 'name') {
      filtered.sort((a, b) => String(a.item.name).localeCompare(String(b.item.name)));
    }
    if (sort === 'price') {
      filtered.sort(
        (a, b) =>
          Number(a.item.price ?? a.item.priceRange ?? Infinity) -
          Number(b.item.price ?? b.item.priceRange ?? Infinity)
      );
    }
    if (sort === 'price-high') filtered.sort((a, b) => Number(b.item.price ?? b.item.priceRange ?? -1) - Number(a.item.price ?? a.item.priceRange ?? -1));
    if (sort === 'rating') filtered.sort((a, b) => Number(b.item.rating || 0) - Number(a.item.rating || 0));
    return filtered;
  }, [data, active, query, city, chosenName, chosenType, goldBadgeOnly, minPrice, maxPriceFilter, priced, sort]);

  const goldVerifiedCount = useMemo(() => {
    const list = (['shops', 'products', 'services'] as const)
      .filter((type) => active === 'all' || type === active)
      .flatMap((type) => data[type]);
    return list.filter((item) => Boolean(item.verified || item.goldBadge)).length;
  }, [data, active]);

  const visibleMapMarkers = useMemo(
    () => (goldBadgeOnly ? mapMarkers.filter((m) => Boolean(m.verified)) : mapMarkers),
    [mapMarkers, goldBadgeOnly]
  );

  const cities = useMemo(
    () =>
      Array.from(
        new Set([...data.shops, ...data.products, ...data.services].map((row) => row.city || row.shopCity).filter(Boolean))
      ).sort(),
    [data]
  );

  // The same category can be in the database under several names; customers see it once.
  const groups = useMemo(() => {
    const listings = active === 'all' ? [...data.shops, ...data.products, ...data.services] : data[active];
    const all = groupCategories(data.categories, listings);
    if (active === 'all') return all;
    const wanted = new Set(
      data.categories
        .filter((row) => (row.categoryType === 'service') === (active === 'services'))
        .map((row) => groupKey(row.name)),
    );
    return all.filter((group) => group.count > 0 || wanted.has(group.key));
  }, [data, active]);
  const chosenGroup = chosenName ? groupKey(chosenName) : '';
  const chooseGroup = (key: string) => {
    chooseCategory(groups.find((group) => group.key === key)?.value || '');
    const url = new URL(window.location.href);
    if (key) url.searchParams.set('category', key);
    else url.searchParams.delete('category');
    url.searchParams.delete('type');
    window.history.replaceState(null, '', url);
  };

  const persistSearch = (term: string) => {
    const trimmed = term.trim();
    if (!trimmed) return;
    setRecentSearches((prev) => {
      const next = [trimmed, ...prev.filter((x) => x.toLowerCase() !== trimmed.toLowerCase())].slice(0, 6);
      try {
        localStorage.setItem('needora_recent_searches', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    persistSearch(query);
    setSearchFocused(false);
    const url = new URL(window.location.href);
    if (query) url.searchParams.set('q', query);
    else url.searchParams.delete('q');
    window.history.replaceState(null, '', url);
  };

  const applySuggestion = (term: string) => {
    setQuery(term);
    persistSearch(term);
    setSearchFocused(false);
  };

  const autocompleteItems = useMemo(() => {
    const qLower = query.trim().toLowerCase();
    const taxonomyMatches = DISCOVERY_CATEGORIES.map((c) => c.name);
    const pool = Array.from(new Set([...remoteSuggestions, ...taxonomyMatches]));
    if (!qLower) return pool.slice(0, 6);
    return pool.filter((item) => item.toLowerCase().includes(qLower)).slice(0, 6);
  }, [query, remoteSuggestions]);

  return (
    <div className="premium-site">
      <Header />
      <main className="directory-page">
        <div className="premium-container">
          <nav className="directory-breadcrumb">
            <Link href="/" className="font-semibold text-[#0C2422] hover:text-[#0B7268] hover:underline">← Home</Link>
            <ArrowRight size={11} />
            <span>{kind === 'all' ? 'Discover' : kind}</span>
          </nav>

          <div className="directory-intro">
            <div>
              <h1>{title || titles[kind]}</h1>
              <p>
                {kind === 'services'
                  ? 'Find electricians, plumbers, AC repair, salons and more.'
                  : kind === 'products'
                    ? 'Compare prices and contact the shop directly.'
                    : 'See what’s close by and contact them directly.'}
              </p>
            </div>
            <span className="directory-stamp">
              <Compass size={30} strokeWidth={1} />
              <small>
                LOOK LOCAL.
                <br />
                FIND MORE.
              </small>
            </span>
          </div>

          {types.length > 0 && categoryName !== 'all' && <SubcategoryRow items={types} value={chosenType?.slug || ''} onChange={chooseType} />}

          <div ref={searchBoxRef} className="directory-search-wrap">
            <form className="directory-search" onSubmit={submit}>
              <Search size={20} className="text-[#0B7268]" />
              <input
                aria-label="Search listings"
                value={query}
                onFocus={() => setSearchFocused(true)}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setSearchFocused(true);
                }}
                placeholder="Try “plumber near Nidamanuru” or “organic groceries under ₹500”…"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search query"
                  className="!w-8 !h-8 !min-h-0 !bg-slate-100 !text-slate-600 hover:!bg-slate-200 !p-0 rounded-full"
                >
                  <X size={14} />
                </button>
              )}
              <button type="submit">
                Find nearby <ArrowRight size={17} />
              </button>
            </form>
            {searchFocused && (autocompleteItems.length > 0 || recentSearches.length > 0) && (
              <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-30 rounded-2xl border border-[#DAE5E1] bg-white p-4 shadow-xl">
                {recentSearches.length > 0 && (
                  <div className="mb-3">
                    <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#546C68] mb-2">
                      <span className="inline-flex items-center gap-1.5"><Clock size={12} /> Recent searches</span>
                      <button
                        type="button"
                        onClick={() => {
                          setRecentSearches([]);
                          try { localStorage.removeItem('needora_recent_searches'); } catch {}
                        }}
                        className="text-[11px] font-semibold text-[#0B7268] hover:underline cursor-pointer"
                      >
                        Clear
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {recentSearches.map((term) => (
                        <button
                          key={term}
                          type="button"
                          onClick={() => applySuggestion(term)}
                          className="rounded-full border border-[#DAE5E1] bg-[#F5F8F6] px-3 py-1 text-xs font-medium text-[#2C4643] hover:border-[#0B7268] hover:bg-[#E3F1EC] hover:text-[#095A54] cursor-pointer transition-colors"
                        >
                          {term}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {autocompleteItems.length > 0 && (
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#546C68] mb-2 inline-flex items-center gap-1.5">
                      <Sparkles size={12} className="text-[#0B7268]" /> Smart suggestions {city ? `for ${city.split(',')[0]}` : ''}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                      {autocompleteItems.map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => applySuggestion(item)}
                          className="flex items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold text-[#0C2422] hover:bg-[#E3F1EC] hover:text-[#095A54] cursor-pointer transition-colors"
                        >
                          <span>{item}</span>
                          <ArrowUpRight size={13} className="text-[#546C68]" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {kind !== 'all' && groups.length > 0 && <CategoryBar groups={groups} value={chosenGroup} onChange={chooseGroup} />}

          {types.length > 0 && categoryName === 'all' && <SubcategoryRow items={types} value={chosenType?.slug || ''} onChange={chooseType} />}

          {kind === 'all' && (
            <div className="editorial-tabs directory-tabs" role="tablist" aria-label="Listing types">
              {(['all', 'shops', 'products', 'services'] as const).map((type) => (
                <button
                  role="tab"
                  aria-selected={active === type}
                  key={type}
                  className={active === type ? 'active' : ''}
                  onClick={() => {
                    setActive(type);
                  }}
                >
                  {type === 'all' ? 'Everything local' : type[0].toUpperCase() + type.slice(1)}
                </button>
              ))}
            </div>
          )}

          <div className="directory-toolbar">
            <div className="flex flex-wrap items-center gap-3">
              <span className="directory-count">
                {loading
                  ? 'Loading…'
                  : `${rows.length} ${rows.length === 1 ? 'result' : 'results'}`}
                {query && (
                  <>
                    {' '}
                    for <strong>“{query}”</strong>
                  </>
                )}
              </span>

              <button
                type="button"
                role="switch"
                aria-checked={goldBadgeOnly}
                onClick={toggleGoldBadge}
                className={`directory-verified inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold tracking-wide transition-all cursor-pointer border ${
                  goldBadgeOnly
                    ? 'border-[#0B7268] bg-gradient-to-r from-[#E3F1EC] via-[#E3F1EC] to-[#1FB592]/20 text-[#0C2422] shadow-sm'
                    : 'border-[#DAE5E1] bg-white text-[#095A54] hover:border-[#0B7268] hover:bg-[#F5F8F6]'
                }`}
              >
                <Award size={14} className={goldBadgeOnly ? 'text-[#0C2422]' : 'text-[#0B7268]'} />
                <span>Verified</span>
                {goldBadgeOnly ? (
                  <Check size={13} className="text-[#1FB592]" />
                ) : (
                  <span className="rounded-full bg-[#F5F8F6] border border-[#DAE5E1] px-1.5 py-0.5 text-[10px] font-bold text-[#095A54]">
                    {goldVerifiedCount}
                  </span>
                )}
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="directory-view inline-flex rounded-full border border-[#DAE5E1] bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                    viewMode === 'list' ? 'bg-[#062B2A] text-white' : 'text-[#2C4643] hover:text-[#0B7268]'
                  }`}
                >
                  <LayoutGrid size={13} /> Grid
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('split')}
                  className={`hidden lg:inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                    viewMode === 'split' ? 'bg-[#062B2A] text-white' : 'text-[#2C4643] hover:text-[#0B7268]'
                  }`}
                >
                  <Columns2 size={13} /> Split
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('map')}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                    viewMode === 'map' ? 'bg-[#062B2A] text-white' : 'text-[#2C4643] hover:text-[#0B7268]'
                  }`}
                >
                  <MapIcon size={13} /> Map
                </button>
              </div>
              <button
                className="directory-filter-toggle"
                aria-expanded={filters}
                onClick={() => setFilters((value) => !value)}
              >
                <SlidersHorizontal size={15} /> Filters{(city || category || goldBadgeOnly || priced) && <span />}
              </button>
              <select
                aria-label="Sort listings"
                value={sort}
                onChange={(event) => setSort(event.target.value)}
              >
                <option value="recommended">Recommended</option>
                <option value="name">Name, A–Z</option>
                {active !== 'shops' && <option value="price">Price, low to high</option>}
                {active !== 'shops' && <option value="price-high">Price, high to low</option>}
                <option value="rating">Best rated</option>
              </select>
            </div>
          </div>

          <div className="directory-layout">
            <aside className={'directory-filters ' + (filters ? 'open' : '')}>
              <div className="directory-filter-heading">
                <span className="eyebrow">Filters</span>
                <button aria-label="Close filters" onClick={() => setFilters(false)}>
                  <X size={16} />
                </button>
              </div>
              <label>
                Neighbourhood
                <select value={city} onChange={(event) => setCity(event.target.value)}>
                  <option value="">All neighbourhoods</option>
                  {cities.map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                  {city && !cities.includes(city) && <option value={city}>{city}</option>}
                </select>
              </label>
              <label>
                Category
                <select value={chosenGroup} onChange={(event) => chooseGroup(event.target.value)}>
                  <option value="">All categories</option>
                  {groups.map((group) => <option key={group.key} value={group.key}>{group.name}</option>)}
                  {chosenGroup && !groups.some((group) => group.key === chosenGroup) && <option value={chosenGroup}>{chosenName}</option>}
                </select>
              </label>
              {active !== 'shops' && (
                <fieldset className="price-range">
                  <legend>Price range</legend>
                  <div className="price-range-boxes">
                    <label><span className="sr-only">Lowest price in rupees</span><input type="number" inputMode="numeric" min={0} value={minPrice} onChange={(event) => setMinPrice(event.target.value)} placeholder="₹ From" /></label>
                    <label><span className="sr-only">Highest price in rupees</span><input type="number" inputMode="numeric" min={0} value={maxPriceFilter} onChange={(event) => setMaxPriceFilter(event.target.value)} placeholder="₹ To" /></label>
                  </div>
                  <div className="price-range-quick">
                    {([['', '500', 'Under ₹500'], ['500', '2000', '₹500 to ₹2,000'], ['2000', '10000', '₹2,000 to ₹10,000'], ['10000', '', 'Over ₹10,000']] as const).map(([from, to, label]) => {
                      const on = minPrice === from && maxPriceFilter === to;
                      return <button key={label} type="button" aria-pressed={on} onClick={() => { setMinPrice(on ? '' : from); setMaxPriceFilter(on ? '' : to); }}>{label}</button>;
                    })}
                  </div>
                </fieldset>
              )}
              <div className="rounded-2xl border border-[#DAE5E1] bg-[#F5F8F6] p-3.5">
                <button
                  type="button"
                  role="switch"
                  aria-checked={goldBadgeOnly}
                  onClick={toggleGoldBadge}
                  className="flex w-full items-center justify-between gap-2 text-left cursor-pointer"
                >
                  <span className="flex items-center gap-2 text-xs font-bold text-[#0C2422]">
                    <Award size={15} className="text-[#0B7268]" />
                    Verified
                  </span>
                  <span
                    className={`inline-flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${
                      goldBadgeOnly ? 'bg-[#0B7268]' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`h-4 w-4 rounded-full bg-white shadow-xs transition-transform ${
                        goldBadgeOnly ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </span>
                </button>
                <p className="mt-1.5 text-[11px] leading-relaxed text-[#546C68]">
                  Show only verified businesses.
                </p>
              </div>
              {(query || city || category || goldBadgeOnly || priced) && (
                <button
                  className="auth-text-link"
                  onClick={() => {
                    setQuery('');
                    setCity('');
                    chooseCategory('');
                    setMinPrice('');
                    setMaxPriceFilter('');
                    setGoldBadgeOnly(false);
                  }}
                >
                  Clear your filters <X size={12} />
                </button>
              )}
              <div className="directory-local-note">
                <h3>Own a business?</h3>
                <p>Listing it on Needora is free.</p>
                <Link href="/sell">
                  List your business <ArrowUpRight size={13} />
                </Link>
              </div>
            </aside>

            <div className="directory-results">
              {viewMode === 'map' && (
                <div className="mb-6 space-y-2">
                  {mapLoading ? (
                    <div className="h-96 rounded-2xl border border-[#DAE5E1] bg-[#F5F8F6] flex items-center justify-center text-xs font-semibold text-[#546C68]">
                      Loading nearby shops &amp; service partners on OpenStreetMap…
                    </div>
                  ) : (
                    <GoogleMapsView
                      mode="directory"
                      heightClass="h-96"
                      markers={visibleMapMarkers}
                      customerPosition={userPos}
                      selectedLocation={focusedLocation ?? undefined}
                    />
                  )}
                </div>
              )}
              {data.dbConnected === false && !loading && !error ? (
                <div className="rounded-2xl border border-[#DAE5E1] bg-white p-8 shadow-sm">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DAE5E1] pb-6 mb-6">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-widest text-[#0B7268]">Preview</span>
                      <h3 className="mt-1 text-xl font-bold text-[#0C2422]">Listings aren’t connected here</h3>
                      <p className="mt-1.5 text-sm text-[#546C68] max-w-2xl">
                        This copy of the site has no database, so real shops and services can’t load. You can still browse the categories.
                      </p>
                    </div>
                    <Link
                      href="/sell"
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#0B7268] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#095A54] transition-colors shrink-0"
                    >
                      List your business <ArrowUpRight size={14} />
                    </Link>
                  </div>
                  <div className="text-xs font-bold uppercase tracking-wider text-[#546C68] mb-3">Categories</div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    {DISCOVERY_CATEGORIES.slice(0, 8).map((cat) => (
                      <Link
                        key={cat.id}
                        href={`/categories/${cat.slug}`}
                        className="rounded-xl border border-[#DAE5E1] bg-[#F5F8F6] p-3 text-left hover:border-[#0B7268] hover:bg-[#E3F1EC]/60 transition-colors"
                      >
                        <div className="text-xs font-bold text-[#0C2422]">{cat.name}</div>
                        <div className="mt-0.5 text-[11px] text-[#546C68]">{cat.count || 'Explore'}</div>
                      </Link>
                    ))}
                  </div>
                </div>
              ) : error ? (
                <div className="premium-empty">
                  <Compass size={32} />
                  <h3>Listings didn’t load</h3>
                  <p>{error}</p>
                  <button onClick={() => void refresh()} className="premium-button">
                    Refresh listings
                  </button>
                </div>
              ) : loading ? (
                <div className="listing-grid">
                  {[1, 2, 3, 4, 5, 6].map((id) => (
                    <div key={id} className="listing-skeleton" />
                  ))}
                </div>
              ) : rows.length ? (
                <div className={viewMode === 'split' ? 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-start' : ''}>
                  <div className={viewMode === 'split' ? 'lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4' : 'listing-grid'}>
                    {rows.map(({ kind, item }) => (
                      <ListingCard
                        key={kind + item.id}
                        kind={kind}
                        item={item}
                        highlighted={focusedId === item.id}
                        onHover={(hovered) => {
                          setFocusedId(hovered.id);
                          const lat = Number(hovered.latitude ?? hovered.lat);
                          const lng = Number(hovered.longitude ?? hovered.lng);
                          if (Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && lng !== 0) {
                            setFocusedLocation({
                              latitude: lat,
                              longitude: lng,
                              address: hovered.address || hovered.city,
                              city: hovered.city,
                            });
                          }
                        }}
                      />
                    ))}
                  </div>
                  {viewMode === 'split' && (
                    <div className="hidden lg:block lg:col-span-5 sticky top-24">
                      <GoogleMapsView
                        mode="directory"
                        heightClass="h-[580px]"
                        markers={visibleMapMarkers}
                        customerPosition={userPos}
                        selectedLocation={focusedLocation ?? undefined}
                      />
                    </div>
                  )}
                </div>
              ) : (
                <div className="premium-empty">
                  <Compass size={36} strokeWidth={1} />
                  <h3>Nothing found</h3>
                  <p>
                    {query || city || category || goldBadgeOnly
                      ? 'Try a different search or clear a filter to explore more.'
                      : 'Approved businesses will appear here as they join.'}
                  </p>
                  <button
                    className="premium-button"
                    onClick={() => {
                      setQuery('');
                      setCity('');
                      chooseCategory('');
                      setGoldBadgeOnly(false);
                      setActive(kind);
                    }}
                  >
                    Explore all {kind === 'all' ? 'listings' : kind} <ArrowRight size={16} />
                  </button>
                  <Link className="auth-text-link" href="/sell">
                    Bring your business to Needora <ArrowUpRight size={14} />
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
