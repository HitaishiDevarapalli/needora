"use client";
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Search, ArrowRight, ArrowUpRight, Compass, SlidersHorizontal, X, MapPin, Map as MapIcon, LayoutGrid, Award, Check } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import GoogleMapsView, { type MapMarkerItem } from '@/components/maps/GoogleMapsView';
import ListingCard, { ListingKind } from './ListingCard';
import { useMarketplace } from './useMarketplace';

type Kind = ListingKind | 'all';
const titles = {
  all: 'Find your kind of local.',
  shops: 'Small shops. Big discoveries.',
  products: 'Everyday finds, close by.',
  services: 'Good people. In your corner.',
};

export default function MarketplaceDirectory({
  kind = 'all',
  categoryName = 'all',
  title,
  initialGoldBadgeOnly = false,
}: {
  kind?: Kind;
  categoryName?: string;
  title?: string;
  initialGoldBadgeOnly?: boolean;
}) {
  const { data, loading, error, refresh } = useMarketplace();
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('');
  const [category, setCategory] = useState(categoryName === 'all' ? '' : categoryName);
  const [goldBadgeOnly, setGoldBadgeOnly] = useState(initialGoldBadgeOnly);
  const [sort, setSort] = useState('recommended');
  const [filters, setFilters] = useState(false);
  const [active, setActive] = useState<Kind>(kind);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [mapMarkers, setMapMarkers] = useState<MapMarkerItem[]>([]);
  const [mapLoading, setMapLoading] = useState(false);
  const [userPos, setUserPos] = useState<{ latitude: number; longitude: number; label?: string } | null>(null);

  useEffect(() => {
    if (viewMode !== 'map') return;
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
    if (params.get('gold') === '1' || params.get('verified') === '1') {
      setGoldBadgeOnly(true);
    }
  }, [categoryName]);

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

  const rows = useMemo(() => {
    const list = (['shops', 'products', 'services'] as const)
      .filter((type) => active === 'all' || type === active)
      .flatMap((type) => data[type].map((item) => ({ kind: type, item })));

    const filtered = list.filter(({ item }) => {
      const text = [item.name, item.description, item.category, item.shopName, item.providerName]
        .join(' ')
        .toLowerCase();
      const location = String(item.city || item.shopCity || '').toLowerCase();
      const selectedCategory = (data.categories.find((row) => row.slug === category)?.name || category)
        .trim()
        .toLowerCase();
      const itemCategory = String(item.category || '').trim().toLowerCase();
      const catOk =
        !selectedCategory ||
        itemCategory === selectedCategory ||
        itemCategory.includes(selectedCategory) ||
        selectedCategory.includes(itemCategory);
      const cityOk = !city || location.includes(city.trim().toLowerCase());
      const goldOk = !goldBadgeOnly || Boolean(item.verified || item.goldBadge);
      return (
        (!query || query.toLowerCase().split(/\s+/).every((word) => text.includes(word))) &&
        cityOk &&
        catOk &&
        goldOk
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
    return filtered;
  }, [data, active, query, city, category, goldBadgeOnly, sort]);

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

  const visibleCategories = useMemo(() => {
    const liveList =
      active === 'services'
        ? data.services
        : active === 'products'
          ? data.products
          : active === 'shops'
            ? data.shops
            : [...data.shops, ...data.products, ...data.services];
    const liveNames = new Set(
      liveList.map((r) => String(r.category || '').trim().toLowerCase()).filter(Boolean)
    );
    const scoped = data.categories.filter((c) => {
      if (active === 'all') return true;
      if (active === 'services') {
        return c.categoryType === 'service' || liveNames.has(String(c.name || '').toLowerCase());
      }
      return (
        c.categoryType === 'shop' ||
        c.categoryType === 'product' ||
        liveNames.has(String(c.name || '').toLowerCase())
      );
    });
    return scoped.length ? scoped : data.categories;
  }, [data, active]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const url = new URL(window.location.href);
    if (query) url.searchParams.set('q', query);
    else url.searchParams.delete('q');
    window.history.replaceState(null, '', url);
  };

  return (
    <div className="premium-site">
      <Header />
      <main className="directory-page">
        <div className="premium-container">
          <nav className="directory-breadcrumb">
            <Link href="/" className="font-semibold text-[#584632] hover:underline">← Back to Storefront</Link>
            <ArrowRight size={11} />
            <span>{kind === 'all' ? 'Discover' : kind}</span>
          </nav>

          <div className="directory-intro">
            <div>
              <span className="eyebrow">THERE’S SOMETHING GOOD AROUND HERE</span>
              <h1>{title || titles[kind]}</h1>
              <p>
                {kind === 'services'
                  ? 'Trusted skills for the everyday and the unexpected.'
                  : kind === 'products'
                    ? 'Discover what your local stores have in store.'
                    : 'Discover the people, places and possibilities nearby.'}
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

          <form className="directory-search" onSubmit={submit}>
            <Search size={20} />
            <input
              aria-label="Search listings"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search a shop, a product, a little help…"
            />
            <button type="submit">
              Find something good <ArrowRight size={17} />
            </button>
          </form>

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
                    setCategory('');
                  }}
                >
                  {type === 'all' ? 'Everything local' : type[0].toUpperCase() + type.slice(1)}
                </button>
              ))}
            </div>
          )}

          <div className="directory-toolbar">
            <div className="flex flex-wrap items-center gap-3">
              <span>
                {loading
                  ? 'Finding your local favourites…'
                  : `${rows.length} ${rows.length === 1 ? 'discovery' : 'discoveries'}`}
                {query && (
                  <>
                    {' '}
                    for <strong>“{query}”</strong>
                  </>
                )}
              </span>

              {/* Dedicated Needora Gold Badge Verified Filter Pill */}
              <button
                type="button"
                role="switch"
                aria-checked={goldBadgeOnly}
                onClick={toggleGoldBadge}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold tracking-wide transition-all cursor-pointer border ${
                  goldBadgeOnly
                    ? 'border-[#C8792C] bg-gradient-to-r from-[#F4D9A0] via-[#F4D9A0] to-[#C8792C] text-[#1b130e] shadow-[0_3px_0_#7a5615,0_8px_20px_-4px_rgba(198,154,61,0.45)]'
                    : 'border-[#C8792C]/55 bg-white text-[#8c6419] hover:border-[#C8792C] hover:bg-[#faf4e6]'
                }`}
              >
                <Award size={14} className={goldBadgeOnly ? 'text-[#1b130e]' : 'text-[#C8792C]'} />
                <span>Needora Gold Badge</span>
                {goldBadgeOnly ? (
                  <Check size={13} className="text-[#1b130e]" />
                ) : (
                  <span className="rounded-full bg-[#faf4e6] border border-[#C8792C]/35 px-1.5 py-0.5 text-[10px] font-bold text-[#8c6419]">
                    {goldVerifiedCount}
                  </span>
                )}
              </button>
            </div>
            <div>
              <button
                type="button"
                onClick={() => setViewMode((m) => (m === 'list' ? 'map' : 'list'))}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#584632]/20 bg-white px-3.5 py-2 text-xs font-semibold text-[#584632] hover:border-[#C8792C] hover:bg-[#faf4e6] cursor-pointer transition-colors"
              >
                {viewMode === 'list' ? <MapIcon size={14} /> : <LayoutGrid size={14} />}
                <span>{viewMode === 'list' ? 'Map View' : 'Grid View'}</span>
              </button>
              <button
                className="directory-filter-toggle"
                aria-expanded={filters}
                onClick={() => setFilters((value) => !value)}
              >
                <SlidersHorizontal size={15} /> Filters{(city || category || goldBadgeOnly) && <span />}
              </button>
              <select
                aria-label="Sort listings"
                value={sort}
                onChange={(event) => setSort(event.target.value)}
              >
                <option value="recommended">Local edit</option>
                <option value="name">Name, A–Z</option>
                {active !== 'shops' && <option value="price">Price, low to high</option>}
              </select>
            </div>
          </div>

          <div className="directory-layout">
            <aside className={'directory-filters ' + (filters ? 'open' : '')}>
              <div className="directory-filter-heading">
                <span className="eyebrow">MAKE IT YOURS</span>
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
                <select value={category} onChange={(event) => setCategory(event.target.value)}>
                  <option value="">All categories</option>
                  {visibleCategories.map((value) => (
                    <option key={value.id} value={value.name}>
                      {value.name}
                    </option>
                  ))}
                  {category &&
                    !visibleCategories.some(
                      (v) => v.name.toLowerCase() === category.toLowerCase() || v.slug === category
                    ) && <option value={category}>{category}</option>}
                </select>
              </label>
              <div className="rounded-2xl border border-[#C8792C]/45 bg-[#faf4e6] p-3.5">
                <button
                  type="button"
                  role="switch"
                  aria-checked={goldBadgeOnly}
                  onClick={toggleGoldBadge}
                  className="flex w-full items-center justify-between gap-2 text-left cursor-pointer"
                >
                  <span className="flex items-center gap-2 text-xs font-bold text-[#584632]">
                    <Award size={15} className="text-[#C8792C]" />
                    Needora Gold Badge
                  </span>
                  <span
                    className={`inline-flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${
                      goldBadgeOnly ? 'bg-[#C8792C]' : 'bg-[#d9ccba]'
                    }`}
                  >
                    <span
                      className={`h-4 w-4 rounded-full bg-white shadow-xs transition-transform ${
                        goldBadgeOnly ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </span>
                </button>
                <p className="mt-1.5 text-[11px] leading-relaxed text-[#6E5A47]">
                  Show only KYC, GSTIN &amp; address-audited Needora Gold Badge merchants.
                </p>
              </div>
              {(query || city || category || goldBadgeOnly) && (
                <button
                  className="auth-text-link"
                  onClick={() => {
                    setQuery('');
                    setCity('');
                    setCategory('');
                    setGoldBadgeOnly(false);
                  }}
                >
                  Clear your filters <X size={12} />
                </button>
              )}
              <div className="directory-local-note">
                <MapPin size={22} strokeWidth={1.2} />
                <h3>
                  A little closer.
                  <br />
                  A little better.
                </h3>
                <p>Every discovery starts with a local business.</p>
                <Link href="/profile/become-merchant">
                  Bring yours to Needora <ArrowUpRight size={13} />
                </Link>
              </div>
            </aside>

            <div className="directory-results">
              {viewMode === 'map' && (
                <div className="mb-6 space-y-2">
                  {mapLoading ? (
                    <div className="h-96 rounded-2xl border border-[#584632]/15 bg-[#FAF3E3] flex items-center justify-center text-xs font-semibold text-[#6E5A47]">
                      Loading nearby shops &amp; service partners on OpenStreetMap…
                    </div>
                  ) : (
                    <GoogleMapsView
                      mode="directory"
                      heightClass="h-96"
                      markers={visibleMapMarkers}
                      customerPosition={userPos}
                    />
                  )}
                </div>
              )}
              {error ? (
                <div className="premium-empty">
                  <Compass size={32} />
                  <h3>Let’s try again.</h3>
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
                <div className="listing-grid">
                  {rows.map(({ kind, item }) => (
                    <ListingCard key={kind + item.id} kind={kind} item={item} />
                  ))}
                </div>
              ) : (
                <div className="premium-empty">
                  <Compass size={36} strokeWidth={1} />
                  <h3>A new discovery is around the corner.</h3>
                  <p>
                    {query || city || category || goldBadgeOnly
                      ? 'Try a different search or clear a filter to explore more.'
                      : 'Our neighbourhood is growing. Approved listings will appear here as local partners join.'}
                  </p>
                  <button
                    className="premium-button"
                    onClick={() => {
                      setQuery('');
                      setCity('');
                      setCategory('');
                      setGoldBadgeOnly(false);
                      setActive(kind);
                    }}
                  >
                    Explore all {kind === 'all' ? 'listings' : kind} <ArrowRight size={16} />
                  </button>
                  <Link className="auth-text-link" href="/profile/become-merchant">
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
