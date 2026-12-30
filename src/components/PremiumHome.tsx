'use client';

import { cleanSlug } from '@/lib/urls';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Header from './Header';
import Footer from './Footer';
import PublishedAiStorefronts from './PublishedAiStorefronts';
import PublishedPromotions from './PublishedPromotions';
import { useCms } from '@/context/CmsContext';
import { useMarketplace } from './marketplace/useMarketplace';
import HomeHero from './home/HomeHero';
import CategoryStreet from './home/CategoryStreet';
import NearbyBusinesses from './home/NearbyBusinesses';
import TrendingProducts from './home/TrendingProducts';
import HomeReels from './home/HomeReels';
import PopularServices from './home/PopularServices';
import NeedoraRing from './home/NeedoraRing';
import NeedoraGlobe from './home/NeedoraGlobe';
import HowItWorks from './home/HowItWorks';
import InstallButton from './app/InstallButton';
import HomeQuestions from './home/HomeQuestions';
import MerchantInvite from './home/MerchantInvite';
import BusinessCard, { type Business } from './home/BusinessCard';
import EnquiryDialog, { type EnquiryTarget } from './home/EnquiryDialog';
import { distanceKm, readCoords, useCity, type Coords } from './home/hooks';
import styles from './home/Home.module.css';

export default function PremiumHome() {
  const { data, loading, error, refresh } = useMarketplace();
  const { cms } = useCms();
  const city = useCity();
  const [coords, setCoords] = useState<Coords | null>(null);
  const [offers, setOffers] = useState<Map<string, string>>(new Map());
  const [enquiry, setEnquiry] = useState<EnquiryTarget | null>(null);

  useEffect(() => {
    const update = () => setCoords(readCoords());
    update();
    window.addEventListener('needora_coords_change', update);
    window.addEventListener('needora_city_change', update);
    return () => {
      window.removeEventListener('needora_coords_change', update);
      window.removeEventListener('needora_city_change', update);
    };
  }, []);

  useEffect(() => {
    let live = true;
    fetch('/api/marketplace/promotions', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((body) => {
        if (!live || !body || body.previewMode) return;
        setOffers(new Map((body.offers || []).filter((o: any) => o.retailer_id).map((o: any) => [o.retailer_id, o.title])));
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);

  const businesses = useMemo<Business[]>(() => {
    const build = (row: Record<string, any>, kind: Business['kind']): Business => {
      const placed = Number.isFinite(row.latitude) && Number.isFinite(row.longitude) && Boolean(row.latitude);
      return {
        id: String(row.id),
        businessId: String(kind === 'shop' ? row.id : row.businessId),
        kind,
        name: String(row.name || row.providerName || ''),
        category: String(row.category || (kind === 'shop' ? 'Local shop' : 'Local service')),
        place: String(row.city || row.address || 'Location not shared'),
        city: row.city,
        href: `${kind === 'shop' ? '/shops' : '/services'}/${cleanSlug(row.slug || row.id)}`,
        image: row.image || row.coverImage || undefined,
        phone: row.phone,
        verified: Boolean(row.verified),
        sample: Boolean(row.sample),
        sponsored: Boolean(row.sponsored),
        rating: Number(row.rating) > 0 ? Number(row.rating) : null,
        reviews: Number(row.reviewsCount) || 0,
        openState: row.openState || null,
        offer: offers.get(String(row.id)),
        distance: coords && placed ? distanceKm(coords, { latitude: row.latitude, longitude: row.longitude }) : null,
        latitude: placed ? row.latitude : undefined,
        longitude: placed ? row.longitude : undefined,
      };
    };
    const rows = [...data.shops.map((s) => build(s, 'shop')), ...data.services.map((s) => build(s, 'service'))];
    // Nearest first when we know where the visitor is, otherwise best reviewed. Payment never affects this order.
    return rows.sort((a, b) =>
      a.distance !== null && b.distance !== null ? a.distance - b.distance : (b.rating || 0) - (a.rating || 0) || b.reviews - a.reviews
    );
  }, [data.shops, data.services, offers, coords]);

  const sponsored = businesses.filter((b) => b.sponsored).slice(0, 4);
  const sample = businesses.some((b) => b.sample);
  const enabled = (key: string) => cms.sections.find((s) => s.key === key)?.enabled !== false;
  const enquire = (b: Business) => setEnquiry({ businessId: b.businessId, businessName: b.name, sample: b.sample });

  return (
    <div className={`premium-site ${styles.page}`}>
      {cms.home?.notice && (
        <p className={styles.notice}>
          {cms.home.noticeHref ? <Link href={cms.home.noticeHref}>{cms.home.notice}</Link> : cms.home.notice}
        </p>
      )}
      <Header />
      <main>
        <HomeHero headline={cms.home?.headline} description={cms.home?.description} />
        {sample && (
          <p className={styles.sampleNote} role="note">
            Preview build: no database is connected, so the listings below are samples, not real businesses.
          </p>
        )}
        {enabled('explore_categories') && <CategoryStreet />}
        <PopularServices />
        <NeedoraRing />
        {enabled('trending_businesses') && (
          <>
            <NearbyBusinesses kind="shop" items={businesses} city={city} coords={coords} loading={loading} error={error} onRetry={() => void refresh()} onEnquire={enquire} />
            <NearbyBusinesses kind="service" items={businesses} city={city} coords={coords} loading={loading} error={error} onRetry={() => void refresh()} onEnquire={enquire} />
          </>
        )}
        {enabled('featured_products') && <TrendingProducts products={data.products} onEnquire={setEnquiry} />}
        {enabled('local_reels') && <HomeReels onEnquire={setEnquiry} />}
        {sponsored.length > 0 && (
          <section className={styles.section} aria-labelledby="sponsored-title">
            <div className={styles.heading}>
              <div>
                <h2 id="sponsored-title">Sponsored businesses</h2>
                <p>These businesses paid to appear here. It doesn’t change their reviews, verification or place in search.</p>
              </div>
            </div>
            <div className={styles.businessGrid}>
              {sponsored.map((item) => <BusinessCard key={item.id} item={item} onEnquire={enquire} disclose />)}
            </div>
          </section>
        )}
        {enabled('trending_offers') && <PublishedPromotions city={city} />}
        <PublishedAiStorefronts />
        <NeedoraGlobe />
        <HowItWorks />
        <section className={`${styles.inner} ${styles.app}`} aria-labelledby="app-title">
          <div>
            <h2 id="app-title">Get the Needora app</h2>
            <p>Free. Download the Android file (APK), or add Needora to an iPhone or computer.</p>
          </div>
          <InstallButton />
        </section>
        <HomeQuestions />
        {enabled('become_partner') && <MerchantInvite />}
      </main>
      <Footer liquid />
      {enquiry && <EnquiryDialog target={enquiry} city={city} onClose={() => setEnquiry(null)} />}
    </div>
  );
}
