'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Building2,
  Clock3,
  Compass,
  Handshake,
  ShoppingBag,
  Store,
  Wrench,
} from 'lucide-react';
import Header from '@/components/Header';
import DiscoveryHero from '@/components/DiscoveryHero';
import LuxuryReveal from '@/components/ui/LuxuryReveal';
import NeedoraReelSlide from '@/components/NeedoraReelSlide';
import StoreTemplateShowcase from '@/components/StoreTemplateShowcase';
import RegionalHeritageShowcase from '@/components/RegionalHeritageShowcase';
import TrendingPicksAndStorefronts from '@/components/TrendingPicksAndStorefronts';
import LatestMoviesSection from '@/components/LatestMoviesSection';
import TodaysNewsSection from '@/components/TodaysNewsSection';
import AiStorefrontThreeSteps from '@/components/AiStorefrontThreeSteps';
import PublishedPromotions from '@/components/PublishedPromotions';
import Footer from '@/components/Footer';
import NeedoraLogo from '@/components/NeedoraLogo';
import ListingCard, { type ListingKind } from '@/components/marketplace/ListingCard';
import { useMarketplace } from '@/components/marketplace/useMarketplace';
import { DEFAULT_CITY, getStoredCity } from '@/lib/preferences';
import { useCms } from '@/context/CmsContext';
import brandStyles from './NeedoraBrandTheme.module.css';
import heroStyles from './DiscoveryHero.module.css';

const ROYAL_PILLARS = [
  {
    icon: Store,
    title: 'Direct Local Boutiques',
    detail: 'Authentic neighbourhood storefronts with real stock and same-day pickup.',
  },
  {
    icon: BadgeCheck,
    title: 'Needora Gold Verified',
    detail: 'Manually vetted merchants honoured for consistency, quality, and care.',
  },
  {
    icon: Clock3,
    title: 'Live Doorstep Experts',
    detail: 'Skilled home specialists booked in seconds with transparent arrival slots.',
  },
  {
    icon: Handshake,
    title: 'Zero Commission Promise',
    detail: 'Fair local pricing that keeps every rupee inside your neighbourhood.',
  },
];

export default function PremiumHome() {
  const { data, loading, error, refresh } = useMarketplace();
  const { cms } = useCms();
  const [city, setCity] = useState(DEFAULT_CITY);
  const [tab, setTab] = useState<ListingKind>('shops');

  useEffect(() => {
    setCity(getStoredCity());
    const update = () => setCity(getStoredCity());
    window.addEventListener('needora_city_change', update);
    return () => window.removeEventListener('needora_city_change', update);
  }, []);

  const enabled = (key: string) =>
    cms.sections.find((section) => section.key === key)?.enabled !== false;

  return (
    <div className={`premium-site ${brandStyles.brand} ${heroStyles.home}`}>
      <Header />
      <main>
        <DiscoveryHero city={city} categoriesEnabled={enabled('explore_categories')} />

        {/* Deep Mocha Luxury Trust & Value Strip */}
        <section
          aria-label="Why shop with Needora"
          className="border-y border-[#F4D9A0]/25 bg-gradient-to-r from-[#584632] via-[#4A3A29] to-[#584632] py-10 text-white"
        >
          <div className="premium-container">
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {ROYAL_PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div
                    key={pillar.title}
                    className="flex items-start gap-4 rounded-2xl border border-[#F4D9A0]/25 bg-white/10 p-4 transition duration-300 hover:-translate-y-1 hover:border-[#F4D9A0]/60 hover:bg-white/15"
                  >
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F4D9A0] text-[#584632]">
                      <Icon size={19} strokeWidth={1.8} />
                    </span>
                    <div>
                      <h3 className="font-serif text-[17px] font-semibold text-white">
                        {pillar.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#F4D9A0]/90">
                        {pillar.detail}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <LuxuryReveal><NeedoraReelSlide /></LuxuryReveal>
        <LuxuryReveal><RegionalHeritageShowcase /></LuxuryReveal>
        <LuxuryReveal><TrendingPicksAndStorefronts /></LuxuryReveal>
        <LuxuryReveal><LatestMoviesSection /></LuxuryReveal>
        <LuxuryReveal><TodaysNewsSection /></LuxuryReveal>
        <LuxuryReveal><StoreTemplateShowcase /></LuxuryReveal>
        <LuxuryReveal><AiStorefrontThreeSteps /></LuxuryReveal>

        <section className="local-edit-section">
          <div className="premium-container">
            <div className="section-heading">
              <div>
                <span className="eyebrow">WORTH GETTING TO KNOW</span>
                <h2>Your next local favourite.</h2>
              </div>
              <Link href={'/' + tab} className="text-arrow">
                Explore all <ArrowUpRight size={17} />
              </Link>
            </div>

            <div className="editorial-tabs" role="tablist" aria-label="Discover listings">
              {(
                [
                  { id: 'shops', name: 'Neighbourhood shops', icon: Store },
                  { id: 'products', name: 'Everyday finds', icon: ShoppingBag },
                  { id: 'services', name: 'People who can help', icon: Wrench },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  role="tab"
                  aria-selected={tab === item.id}
                  onClick={() => setTab(item.id)}
                  className={tab === item.id ? 'active' : ''}
                >
                  <item.icon size={17} />
                  {item.name}
                  <span>{data[item.id].length.toString().padStart(2, '0')}</span>
                </button>
              ))}
            </div>

            {error ? (
              <div className="premium-empty">
                <Compass size={32} />
                <h3>Let’s try that again.</h3>
                <p>{error}</p>
                <button className="premium-button" onClick={() => void refresh()}>
                  Refresh listings <ArrowRight size={17} />
                </button>
              </div>
            ) : loading ? (
              <div className="listing-grid home-listing-grid">
                {[1, 2, 3].map((id) => (
                  <div className="listing-skeleton" key={id} />
                ))}
              </div>
            ) : data[tab].length ? (
              <div className="listing-grid home-listing-grid">
                {data[tab].slice(0, 3).map((item) => (
                  <ListingCard key={item.id} kind={tab} item={item} />
                ))}
              </div>
            ) : (
              <div className="premium-empty local-empty">
                <div className="empty-city-art" aria-hidden="true">
                  <Store size={46} strokeWidth={1} />
                  <span />
                  <Building2 size={74} strokeWidth={0.8} />
                  <span />
                  <Store size={54} strokeWidth={1} />
                </div>
                <h3>Good things are taking root.</h3>
                <p>
                  Our local community is growing. Explore the categories or bring your business to
                  the neighbourhood.
                </p>
                <div>
                  <Link className="premium-button" href="/profile/become-merchant">
                    Be part of the neighbourhood <ArrowUpRight size={17} />
                  </Link>
                  <Link href="/categories" className="auth-text-link">
                    Browse categories
                  </Link>
                </div>
              </div>
            )}
          </div>
        </section>

        <PublishedPromotions />

        <section className="discovery-stories">
          <div className="premium-container">
            <Link href="/shops" className="story-tile story-large">
              <img
                src="/images/catalog/fashion-ethnic-wardrobe.jpg"
                alt="Find something special from local businesses"
                loading="lazy"
                className="object-cover object-center"
              />
              <div>
                <span className="eyebrow light">THE EVERYDAY, REIMAGINED</span>
                <h2>
                  Something special.
                  <br />
                  Somewhere local.
                </h2>
                <span className="story-link">
                  Take a look around <ArrowUpRight size={19} />
                </span>
              </div>
            </Link>
            <Link href="/services" className="story-tile story-small">
              <img
                src="/images/catalog/service-beauty-salon.jpg"
                alt="Discover skilled local service professionals"
                loading="lazy"
                className="object-cover object-top"
              />
              <div>
                <span className="eyebrow light">GOOD PEOPLE. GREAT AT WHAT THEY DO.</span>
                <h2>
                  Life’s easier
                  <br />
                  with a local.
                </h2>
                <span className="story-link">
                  Meet the experts <ArrowUpRight size={19} />
                </span>
              </div>
            </Link>
          </div>
        </section>

        <section className="how-local-works">
          <div className="premium-container">
            <div>
              <span className="eyebrow">LESS SEARCHING. MORE LIVING.</span>
              <h2>
                Local, made
                <br />
                <em>beautifully simple.</em>
              </h2>
              <Link href="/how-it-works" className="text-arrow">
                The Needora way <ArrowUpRight size={17} />
              </Link>
            </div>
            <ol>
              {[
                {
                  number: '01',
                  title: 'Find your kind of local.',
                  text: 'Explore shops, products and services around your neighbourhood.',
                },
                {
                  number: '02',
                  title: 'Get to know the good ones.',
                  text: 'Browse approved profiles and connect directly with a local business.',
                },
                {
                  number: '03',
                  title: 'Make it an everyday thing.',
                  text: 'Save a favourite, book a visit, or arrange your next store pickup.',
                },
              ].map((item) => (
                <li key={item.number}>
                  <span>{item.number}</span>
                  <div>
                    <h3>{item.title}</h3>
                    <p>{item.text}</p>
                  </div>
                  <ArrowUpRight size={18} />
                </li>
              ))}
            </ol>
          </div>
        </section>

        {enabled('become_partner') && (
          <section className="premium-partner">
            <div className="premium-container">
              <div className="partner-pin-art" aria-hidden="true">
                <NeedoraLogo variant="symbol" size="lg" />
              </div>
              <div>
                <span className="eyebrow">FOR THE PEOPLE WHO MAKE A PLACE</span>
                <h2>
                  Your business.
                  <br />
                  Your neighbourhood.
                  <br />
                  <em>A bigger possibility.</em>
                </h2>
                <p>
                  Bring your store or your skills to Needora. We’ll help your neighbourhood find
                  you.
                </p>
                <Link className="premium-button" href="/profile/become-merchant">
                  Become a local partner <ArrowUpRight size={18} />
                </Link>
              </div>
              <div className="partner-aside">
                <Store size={29} strokeWidth={1.4} />
                <h3>
                  Built for local.
                  <br />
                  Made for you.
                </h3>
                <p>A dedicated workspace for your listings, enquiries and customers.</p>
                <Link href="/merchant">
                  Explore your workspace <ArrowRight size={18} />
                </Link>
              </div>
            </div>
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
}
