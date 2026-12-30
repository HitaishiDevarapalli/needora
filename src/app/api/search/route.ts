import { cleanSlug } from '@/lib/urls';
import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { publicAssetUrl } from '@/lib/supabase/catalog';
import { loadRatings } from '@/lib/supabase/listingSignals';
import { DISCOVERY_CATEGORIES, SERVICE_CATEGORIES, SHOP_CATEGORIES } from '@/lib/catalog/taxonomy';

export const dynamic = 'force-dynamic';

export type SearchKind = 'all' | 'shops' | 'products' | 'services';
export type SearchSort = 'recommended' | 'price_asc' | 'price_desc' | 'rating' | 'distance' | 'name';

export interface SearchResultItem {
  id: string;
  kind: 'shops' | 'products' | 'services';
  title: string;
  subtitle: string;
  category: string;
  city: string;
  address: string;
  image: string;
  href: string;
  verified: boolean;
  rating: number | null;
  reviewCount: number;
  priceInr: number | null;
  mrpInr: number | null;
  distanceKm: number | null;
  latitude: number | null;
  longitude: number | null;
  phone?: string;
  score: number;
  matchReasons: string[];
}

const POPULAR_QUERY_SUGGESTIONS = [
  'Electrician',
  'Plumber',
  'Pharmacy',
  'Grocery stores',
  'AC repair',
  'Fresh sweets',
];

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

const STOP_WORDS = new Set([
  'in',
  'at',
  'near',
  'nearby',
  'around',
  'for',
  'the',
  'a',
  'an',
  'and',
  'or',
  'of',
  'with',
  'find',
  'search',
  'best',
  'top',
  'good',
  'under',
  'below',
  'less',
  'than',
  'rs',
  'inr',
  'price',
  'me',
]);

/** Short words must begin a word, so "ac" finds "AC repair" but not "Pack". */
function mentions(text: string, term: string) {
  if (term.length > 3 || !/^[a-z0-9]+$/.test(term)) return text.includes(term);
  return new RegExp(`\\b${term}`).test(text);
}

function extractNaturalIntent(rawQuery: string) {
  const normalized = rawQuery.trim().toLowerCase();
  const maxPriceMatch = normalized.match(/(?:under|below|less than|max|<=)\s*(?:rs\.?|inr|₹)?\s*(\d{2,6})/i);
  const extractedMaxPrice = maxPriceMatch ? Number(maxPriceMatch[1]) : null;
  const wantsVerified = /\b(verified|trusted|certified|official)\b/i.test(normalized);

  const tokens = normalized
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length >= 2 && !STOP_WORDS.has(token) && !/^\d+$/.test(token));

  return {
    normalized,
    extractedMaxPrice: Number.isFinite(extractedMaxPrice) ? extractedMaxPrice : null,
    wantsVerified,
    tokens,
  };
}

function buildSuggestions(
  q: string,
  items: SearchResultItem[],
  cities: string[],
  categories: string[]
) {
  const query = q.trim().toLowerCase();
  const suggestions = new Set<string>();

  if (!query) {
    POPULAR_QUERY_SUGGESTIONS.forEach((s) => suggestions.add(s));
    categories.slice(0, 4).forEach((c) => suggestions.add(c));
    return Array.from(suggestions).slice(0, 8);
  }

  for (const item of items) {
    if (item.title.toLowerCase().includes(query)) suggestions.add(item.title);
    if (item.category.toLowerCase().includes(query)) suggestions.add(item.category);
    if (suggestions.size >= 8) break;
  }

  for (const cat of [...SHOP_CATEGORIES, ...SERVICE_CATEGORIES, ...DISCOVERY_CATEGORIES]) {
    if (cat.name.toLowerCase().includes(query)) suggestions.add(cat.name);
    if (suggestions.size >= 8) break;
  }

  for (const city of cities) {
    if (city.toLowerCase().includes(query)) suggestions.add(city);
    if (suggestions.size >= 8) break;
  }

  return Array.from(suggestions).slice(0, 8);
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get('q') || '').trim();
  const rawKind = (searchParams.get('kind') || 'all').toLowerCase();
  const kind: SearchKind =
    rawKind === 'shops' || rawKind === 'products' || rawKind === 'services' ? rawKind : 'all';
  const category = (searchParams.get('category') || '').trim();
  const cityFilter = (searchParams.get('city') || '').trim();
  const verifiedParam = searchParams.get('verified') === 'true';
  const minPriceParam = searchParams.get('minPrice');
  const maxPriceParam = searchParams.get('maxPrice');
  const sortParam = (searchParams.get('sort') || 'recommended') as SearchSort;
  const latParam = Number(searchParams.get('lat'));
  const lngParam = Number(searchParams.get('lng'));
  const hasCoords = Number.isFinite(latParam) && Number.isFinite(lngParam) && latParam !== 0 && lngParam !== 0;
  const page = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1);
  const limit = Math.min(80, Math.max(1, Number.parseInt(searchParams.get('limit') || '36', 10) || 36));

  const db = getSupabaseServiceClient();
  if (!db) {
    return NextResponse.json({
      ok: true,
      dbConnected: false,
      query: q,
      kind,
      results: [],
      suggestions: buildSuggestions(q, [], [], DISCOVERY_CATEGORIES.map((c) => c.name)),
      facets: {
        cities: [],
        categories: DISCOVERY_CATEGORIES.map((c) => c.name),
      },
      pagination: { page: 1, limit, total: 0, totalPages: 0 },
      message: 'Live directory database is not configured in this environment.',
    });
  }

  try {
    const [retailersRes, providersRes, productsRes, servicesRes, ratings] = await Promise.all([
      db
        .from('retailer_profiles')
        .select('id,slug,business_name,primary_category,city,state,address_line,contact_phone,kyc_status,cover_image_url,logo_url,latitude,longitude')
        .eq('kyc_status', 'approved')
        .eq('is_active', true)
        .limit(1000),
      db
        .from('service_provider_profiles')
        .select('id,slug,provider_name,primary_category,skills,city,state,workshop_address,contact_phone,profile_image_url,is_online,approval_status,latitude,longitude')
        .eq('approval_status', 'active')
        .eq('is_active', true)
        .limit(1000),
      db
        .from('products')
        .select('id,slug,retailer_id,product_name,brand,category,base_price,mrp,image_paths')
        .eq('is_active', true)
        .eq('is_available', true)
        .in('moderation_status', ['approved', 'published'])
        .limit(1000),
      db
        .from('services')
        .select('id,slug,provider_id,service_name,category,price_inr,image_paths')
        .eq('is_active', true)
        .in('moderation_status', ['approved', 'published'])
        .limit(1000),
      loadRatings(db),
    ]);
    for (const result of [retailersRes, providersRes, productsRes, servicesRes]) {
      if (result.error) throw result.error;
    }

    const retailerMap = new Map<string, any>();
    for (const r of (retailersRes.data as any[]) || []) {
      retailerMap.set(r.id, r);
    }

    const providerMap = new Map<string, any>();
    for (const p of (providersRes.data as any[]) || []) {
      providerMap.set(p.id, p);
    }

    const items: SearchResultItem[] = [];
    const citySet = new Set<string>();
    const categorySet = new Set<string>();

    for (const r of retailerMap.values()) {
      const ratingStats = ratings.get(r.id);
      const lat = typeof r.latitude === 'number' ? r.latitude : null;
      const lng = typeof r.longitude === 'number' ? r.longitude : null;
      const city = r.city || 'Vijayawada';
      const cat = r.primary_category || 'Local Shop';
      citySet.add(city);
      categorySet.add(cat);

      items.push({
        id: r.id,
        kind: 'shops',
        title: r.business_name || 'Local Store',
        subtitle: `${cat} · ${city}`,
        category: cat,
        city,
        address: [r.address_line, r.city, r.state].filter(Boolean).join(', '),
        image: r.cover_image_url || r.logo_url || '',
        href: `/shops/${cleanSlug(r.slug || r.id)}`,
        verified: r.kyc_status === 'approved',
        rating: ratingStats?.rating ?? null,
        reviewCount: ratingStats ? ratingStats.count : 0,
        priceInr: null,
        mrpInr: null,
        distanceKm: hasCoords && lat !== null && lng !== null ? haversineKm(latParam, lngParam, lat, lng) : null,
        latitude: lat,
        longitude: lng,
        phone: r.contact_phone || undefined,
        score: 0,
        matchReasons: [],
      });
    }

    for (const p of (productsRes.data as any[]) || []) {
      const shop = retailerMap.get(p.retailer_id);
      if (!shop) continue;
      const lat = typeof shop.latitude === 'number' ? shop.latitude : null;
      const lng = typeof shop.longitude === 'number' ? shop.longitude : null;
      const ratingStats = ratings.get(shop.id);
      const city = shop.city || 'Vijayawada';
      const cat = p.category || shop.primary_category || 'Local Product';
      citySet.add(city);
      categorySet.add(cat);

      items.push({
        id: p.id,
        kind: 'products',
        title: p.product_name || 'Local Product',
        subtitle: `${p.brand ? `${p.brand} · ` : ''}${shop.business_name || 'Local retailer'}`,
        category: cat,
        city,
        address: [shop.business_name, shop.address_line, city].filter(Boolean).join(', '),
        image: publicAssetUrl('product-images', p.image_paths?.[0]) || '',
        href: `/products/${cleanSlug(p.slug || p.id)}`,
        verified: shop.kyc_status === 'approved',
        rating: ratingStats?.rating ?? null,
        reviewCount: ratingStats ? ratingStats.count : 0,
        priceInr: p.base_price !== null && p.base_price !== undefined ? Number(p.base_price) : null,
        mrpInr: p.mrp !== null && p.mrp !== undefined ? Number(p.mrp) : null,
        distanceKm: hasCoords && lat !== null && lng !== null ? haversineKm(latParam, lngParam, lat, lng) : null,
        latitude: lat,
        longitude: lng,
        phone: shop.contact_phone || undefined,
        score: 0,
        matchReasons: [],
      });
    }

    for (const s of (servicesRes.data as any[]) || []) {
      const prov = providerMap.get(s.provider_id);
      if (!prov) continue;
      const lat = typeof prov.latitude === 'number' ? prov.latitude : null;
      const lng = typeof prov.longitude === 'number' ? prov.longitude : null;
      const ratingStats = ratings.get(prov.id);
      const city = prov.city || 'Vijayawada';
      const cat = s.category || prov.primary_category || 'Local Service';
      citySet.add(city);
      categorySet.add(cat);

      items.push({
        id: s.id,
        kind: 'services',
        title: s.service_name || prov.provider_name || 'Local Service',
        subtitle: `${prov.provider_name || 'Verified Expert'}${prov.is_online ? ' · Online Now' : ''}`,
        category: cat,
        city,
        address: [prov.workshop_address, city, prov.state].filter(Boolean).join(', '),
        image: publicAssetUrl('product-images', s.image_paths?.[0]) || prov.profile_image_url || '',
        href: `/services/${cleanSlug(s.slug || s.id)}`,
        verified: prov.approval_status === 'active',
        rating: ratingStats?.rating ?? null,
        reviewCount: ratingStats ? ratingStats.count : 0,
        priceInr: s.price_inr !== null && s.price_inr !== undefined ? Number(s.price_inr) : null,
        mrpInr: null,
        distanceKm: hasCoords && lat !== null && lng !== null ? haversineKm(latParam, lngParam, lat, lng) : null,
        latitude: lat,
        longitude: lng,
        phone: prov.contact_phone || undefined,
        score: 0,
        matchReasons: [],
      });
    }

    const intent = extractNaturalIntent(q);
    const minPrice = minPriceParam !== null && minPriceParam !== '' ? Number(minPriceParam) : null;
    const explicitMaxPrice = maxPriceParam !== null && maxPriceParam !== '' ? Number(maxPriceParam) : null;
    const effectiveMaxPrice =
      explicitMaxPrice !== null && Number.isFinite(explicitMaxPrice)
        ? explicitMaxPrice
        : intent.extractedMaxPrice;

    const requireVerified = verifiedParam || intent.wantsVerified;

    const filtered = items
      .filter((item) => (kind === 'all' ? true : item.kind === kind))
      .filter((item) =>
        !category || category.toLowerCase() === 'all'
          ? true
          : item.category.toLowerCase().includes(category.toLowerCase()) ||
            item.title.toLowerCase().includes(category.toLowerCase())
      )
      .filter((item) =>
        !cityFilter || cityFilter.toLowerCase().startsWith('all')
          ? true
          : item.city.toLowerCase().includes(cityFilter.split(',')[0].trim().toLowerCase()) ||
            item.address.toLowerCase().includes(cityFilter.split(',')[0].trim().toLowerCase())
      )
      .filter((item) => (requireVerified ? item.verified : true))
      .filter((item) =>
        minPrice !== null && Number.isFinite(minPrice)
          ? item.priceInr !== null && item.priceInr >= minPrice
          : true
      )
      .filter((item) =>
        effectiveMaxPrice !== null && Number.isFinite(effectiveMaxPrice)
          ? item.priceInr !== null && item.priceInr <= effectiveMaxPrice
          : true
      )
      .map((item) => {
        const haystack = `${item.title} ${item.subtitle} ${item.category} ${item.city} ${item.address}`.toLowerCase();
        const reasons: string[] = [];
        let score = 0;

        if (intent.normalized && mentions(haystack, intent.normalized)) {
          score += 6;
          reasons.push('Exact query match');
        }
        let tokenMatches = 0;
        for (const token of intent.tokens) {
          if (mentions(item.title.toLowerCase(), token)) {
            score += 4;
            tokenMatches += 1;
          } else if (mentions(haystack, token)) {
            score += 2;
            tokenMatches += 1;
          }
        }
        if (intent.tokens.length > 0 && tokenMatches === 0) {
          return { ...item, score: -1, matchReasons: reasons };
        }

        if (item.verified) {
          score += 2;
          reasons.push('Verified Needora partner');
        }
        if (item.rating !== null) {
          score += item.rating * 0.5;
          reasons.push(`${item.rating.toFixed(1)}★ (${item.reviewCount} reviews)`);
        }
        if (item.distanceKm !== null) {
          score += Math.max(0, 3 - item.distanceKm * 0.2);
          reasons.push(`${item.distanceKm} km away`);
        }
        if (effectiveMaxPrice !== null && item.priceInr !== null && item.priceInr <= effectiveMaxPrice) {
          score += 1.5;
          reasons.push(`Within ₹${effectiveMaxPrice}`);
        }

        return {
          ...item,
          score,
          matchReasons: reasons,
        };
      })
      .filter((item) => item.score >= 0);

    filtered.sort((a, b) => {
      if (sortParam === 'price_asc') {
        return (a.priceInr ?? Number.MAX_SAFE_INTEGER) - (b.priceInr ?? Number.MAX_SAFE_INTEGER);
      }
      if (sortParam === 'price_desc') {
        return (b.priceInr ?? -1) - (a.priceInr ?? -1);
      }
      if (sortParam === 'rating') {
        return (b.rating ?? 0) - (a.rating ?? 0);
      }
      if (sortParam === 'distance') {
        return (a.distanceKm ?? Number.MAX_SAFE_INTEGER) - (b.distanceKm ?? Number.MAX_SAFE_INTEGER);
      }
      if (sortParam === 'name') {
        return a.title.localeCompare(b.title);
      }
      return b.score - a.score;
    });

    const total = filtered.length;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;
    const pagedResults = filtered.slice(start, start + limit);

    return NextResponse.json({
      ok: true,
      dbConnected: true,
      query: q,
      kind,
      intent: {
        tokens: intent.tokens,
        maxPriceInr: effectiveMaxPrice,
        verifiedOnly: requireVerified,
      },
      results: pagedResults,
      suggestions: buildSuggestions(q, items, Array.from(citySet), Array.from(categorySet)),
      facets: {
        cities: Array.from(citySet).sort(),
        categories: Array.from(categorySet).sort(),
      },
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    });
  } catch (error) {
    console.error('GET /api/search failed:', error);
    return NextResponse.json(
      { ok: false, error: 'Search query failed. Please try again.' },
      { status: 500 }
    );
  }
}
