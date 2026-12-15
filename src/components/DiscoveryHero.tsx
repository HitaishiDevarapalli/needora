'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  MapPin,
  Play,
  Search,
  Store,
  Wrench,
} from 'lucide-react';
import { useLanguage, type SupportedLang } from '@/context/LanguageContext';
import { NEEDORA_CATEGORIES } from '@/data/needoraCategories';
import DoraMascot3D from '@/components/three/DoraMascot3D';
import styles from './DiscoveryHero.module.css';

interface HeroTaglineSlide {
  lead: string;
  gold: string;
  tail: string;
  subtitle: string;
}

interface RealPhotoSlide {
  src: string;
  alt: string;
  label: string;
  area: string;
}

const HERO_BACKDROP_PHOTOS: RealPhotoSlide[] = [
  {
    src: '/images/pillar-shops.jpg',
    alt: 'Local neighbourhood retail boutique storefront',
    label: 'Neighbourhood Boutiques',
    area: 'Curated Storefronts',
  },
  {
    src: '/images/catalog/dining-artisan-coffee.jpg',
    alt: 'Artisan local cafe serving freshly brewed coffee',
    label: 'Artisan Cafes & Dining',
    area: 'Freshly Crafted Daily',
  },
  {
    src: '/images/catalog/fashion-ethnic-wardrobe.jpg',
    alt: 'Handpicked festive ethnic wear at a local boutique',
    label: 'Heritage Fashion Houses',
    area: 'Direct From Looms',
  },
  {
    src: '/images/catalog/homedecor-living-sofa.jpg',
    alt: 'Warm handcrafted furniture and home interiors showroom',
    label: 'Home & Living Ateliers',
    area: 'Timeless Craftsmanship',
  },
  {
    src: '/images/catalog/grocery-organic-basket.jpg',
    alt: 'Fresh organic produce and local gourmet provisions',
    label: 'Farm-Fresh Provisions',
    area: 'Same-Day Harvest',
  },
  {
    src: '/images/catalog/dining-dum-biryani.jpg',
    alt: 'Traditional culinary kitchen specialties',
    label: 'Signature Kitchens',
    area: 'Authentic Local Flavours',
  },
  {
    src: '/images/catalog/electronics-smart-tv.jpg',
    alt: 'Trusted electronics showroom displays',
    label: 'Verified Electronics',
    area: 'Authorized Local Dealers',
  },
  {
    src: '/images/catalog/service-beauty-salon.jpg',
    alt: 'Boutique wellness and grooming studio',
    label: 'Wellness & Grooming',
    area: 'Certified Specialists',
  },
];

const GALLERY_PRIMARY_PHOTOS: RealPhotoSlide[] = [
  {
    src: '/images/catalog/fashion-ethnic-wardrobe.jpg',
    alt: 'Handloom and festive couture boutique',
    label: 'Boutique Apparel',
    area: 'Verified Local Designers',
  },
  {
    src: '/images/catalog/homedecor-cane-chair.jpg',
    alt: 'Artisan woven cane chair in warm wood interior',
    label: 'Artisan Decor',
    area: 'Handcrafted Furniture',
  },
  {
    src: '/images/catalog/dining-artisan-coffee.jpg',
    alt: 'Specialty roastery and neighborhood cafe',
    label: 'Roasteries & Cafes',
    area: 'Neighbourhood Favourites',
  },
  {
    src: '/images/catalog/grocery-spices-grains.jpg',
    alt: 'Aromatic whole spices and gourmet grains',
    label: 'Spice & Pantry',
    area: 'Pure Regional Sourcing',
  },
];

const GALLERY_TOP_PHOTOS: RealPhotoSlide[] = [
  {
    src: '/images/catalog/dining-dum-biryani.jpg',
    alt: 'Authentic royal culinary kitchen',
    label: 'Fine Local Dining',
    area: 'Heritage Recipes',
  },
  {
    src: '/images/catalog/electronics-headphones.jpg',
    alt: 'Premium audio and electronics retail',
    label: 'Audio & Tech',
    area: 'Genuine Warranty',
  },
  {
    src: '/images/catalog/grocery-fresh-produce.jpg',
    alt: 'Fresh orchard vegetables and fruits',
    label: 'Fresh Markets',
    area: 'Morning Stock',
  },
  {
    src: '/images/catalog/homedecor-warm-lamp.jpg',
    alt: 'Warm ambient lighting store',
    label: 'Lighting Studios',
    area: 'Warm Interiors',
  },
];

const GALLERY_BOTTOM_PHOTOS: RealPhotoSlide[] = [
  {
    src: '/images/catalog/service-beauty-salon.jpg',
    alt: 'Luxury salon and grooming expert',
    label: 'Salon & Spa',
    area: 'Trusted Professionals',
  },
  {
    src: '/images/catalog/fashion-kurta-sneakers.jpg',
    alt: 'Contemporary local footwear and apparel store',
    label: 'Style & Footwear',
    area: 'Curated Collections',
  },
  {
    src: '/images/catalog/pharmacy-skincare-care.jpg',
    alt: 'Trusted neighborhood pharmacy and skincare',
    label: 'Pharmacy & Care',
    area: 'Authentic Essentials',
  },
  {
    src: '/images/catalog/service-cleaning-home.jpg',
    alt: 'Dedicated home care service specialist',
    label: 'Home Concierge',
    area: 'Live Arrival Slots',
  },
];

const CATEGORY_PHOTOS: string[] = [
  '/images/pillar-shops.jpg',
  '/images/catalog/pharmacy-skincare-care.jpg',
  '/images/catalog/dining-artisan-coffee.jpg',
  '/images/catalog/service-cleaning-home.jpg',
  '/images/catalog/electronics-smart-tv.jpg',
  '/images/catalog/pharmacy-vitamins.jpg',
  '/images/catalog/homedecor-living-sofa.jpg',
  '/images/catalog/service-ac-technician.jpg',
];

const HERO_TAGLINES: Record<SupportedLang, HeroTaglineSlide[]> = {
  en: [
    {
      lead: 'Discover the',
      gold: 'Good',
      tail: 'Nearby.',
      subtitle: 'Your local world — curated, authentic, and effortlessly close.',
    },
    {
      lead: 'Trusted Shops,',
      gold: 'Zero',
      tail: 'Commission.',
      subtitle: 'Connect directly with verified neighbourhood stores & real local craft.',
    },
    {
      lead: 'Local Experts,',
      gold: 'Booked',
      tail: 'in Seconds.',
      subtitle: 'Background-checked home specialists with transparent doorstep slots.',
    },
    {
      lead: 'Meet Dora,',
      gold: 'Your',
      tail: 'City Guide.',
      subtitle: 'Voice & AI local discovery in English, తెలుగు & हिंदी — always nearby.',
    },
  ],
  te: [
    {
      lead: 'మీ పరిసరాల్లో',
      gold: 'మంచిని',
      tail: 'కనుగొనండి.',
      subtitle: 'మీ స్థానిక ప్రపంచం — మరింత సులభంగా, మరింత దగ్గరగా.',
    },
    {
      lead: 'నమ్మకమైన షాపులు,',
      gold: 'జీరో',
      tail: 'కమీషన్.',
      subtitle: 'ధృవీకరించిన స్థానిక దుకాణాలతో నేరుగా కనెక్ట్ అవ్వండి.',
    },
    {
      lead: 'స్థానిక నిపుణులు,',
      gold: 'క్షణాల్లో',
      tail: 'బుకింగ్.',
      subtitle: 'ధృవీకరించిన హోమ్ టెక్నీషియన్లతో లైవ్ స్లాట్ బుకింగ్.',
    },
    {
      lead: 'డోరాను కలవండి,',
      gold: 'మీ నగర',
      tail: 'గైడ్.',
      subtitle: 'తెలుగు, English & हिंदी లో తక్షణ స్థానిక AI సహాయం.',
    },
  ],
  hi: [
    {
      lead: 'अपने आस-पास',
      gold: 'बेहतरीन',
      tail: 'खोजें।',
      subtitle: 'आपकी स्थानीय दुनिया — अधिक स्मार्ट, आसान और करीब।',
    },
    {
      lead: 'भरोसेमंद दुकानें,',
      gold: 'ज़ीरो',
      tail: 'कमीशन।',
      subtitle: 'सत्यापित पड़ोसी स्टोर्स और असली ऑफ़र्स से सीधे जुड़ें।',
    },
    {
      lead: 'स्थानीय विशेषज्ञ,',
      gold: 'सेकंडों में',
      tail: 'बुकिंग।',
      subtitle: 'सत्यापित होम टेक्नीशियन और लाइव टाइम स्लॉट्स।',
    },
    {
      lead: 'डोरा से मिलें,',
      gold: 'आपकी सिटी',
      tail: 'गाइड।',
      subtitle: 'हिंदी, English और తెలుగు में तुरंत स्थानीय AI खोज।',
    },
  ],
};

const COPY: Record<
  SupportedLang,
  {
    nearby: string;
    dora: string;
    guide: string;
    ask: string;
    categories: string;
    all: string;
    more: string;
    items: string[];
  }
> = {
  en: {
    nearby: 'Nearby',
    dora: 'Meet Dora',
    guide: 'Your personal local concierge',
    ask: 'Ask Dora',
    categories: 'Explore categories',
    all: 'View all',
    more: 'More categories',
    items: NEEDORA_CATEGORIES.map((item) => item.name),
  },
  te: {
    nearby: 'సమీపంలో',
    dora: 'డోరాను కలవండి',
    guide: 'మీ స్థానిక AI సహాయకురాలు',
    ask: 'డోరాను అడగండి',
    categories: 'వర్గాలను చూడండి',
    all: 'అన్నీ',
    more: 'మరిన్ని వర్గాలు',
    items: [
      'దుకాణాలు',
      'ఫార్మసీలు',
      'రెస్టారెంట్లు',
      'గృహ సేవలు',
      'విద్య',
      'ఆరోగ్యం',
      'రియల్ ఎస్టేట్',
      'స్థానిక సేవలు',
    ],
  },
  hi: {
    nearby: 'आस-पास',
    dora: 'डोरा से मिलें',
    guide: 'आपकी स्थानीय एआई सहायक',
    ask: 'डोरा से पूछें',
    categories: 'श्रेणियाँ खोजें',
    all: 'सभी देखें',
    more: 'और श्रेणियाँ',
    items: [
      'दुकानें',
      'फ़ार्मेसी',
      'रेस्तरां',
      'घरेलू सेवाएँ',
      'शिक्षा',
      'स्वास्थ्य',
      'रियल एस्टेट',
      'स्थानीय सेवाएँ',
    ],
  },
};

interface DiscoveryHeroProps {
  city: string;
  categoriesEnabled: boolean;
}

export default function DiscoveryHero({ city, categoriesEnabled }: DiscoveryHeroProps) {
  const router = useRouter();
  const { lang, t } = useLanguage();
  const copy = COPY[lang] ?? COPY.en;
  const taglines = HERO_TAGLINES[lang] ?? HERO_TAGLINES.en;

  const [taglineIndex, setTaglineIndex] = useState(0);
  const [backdropIndex, setBackdropIndex] = useState(0);
  const [primaryPhotoIndex, setPrimaryPhotoIndex] = useState(0);
  const [topPhotoIndex, setTopPhotoIndex] = useState(0);
  const [bottomPhotoIndex, setBottomPhotoIndex] = useState(0);

  const railRef = useRef<HTMLDivElement | null>(null);
  const doraRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const taglineTimer = window.setInterval(() => {
      setTaglineIndex((prev) => (prev + 1) % taglines.length);
    }, 3000);
    return () => window.clearInterval(taglineTimer);
  }, [taglines.length]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const backdropTimer = window.setInterval(() => {
      setBackdropIndex((prev) => (prev + 1) % HERO_BACKDROP_PHOTOS.length);
    }, 4200);
    const primaryTimer = window.setInterval(() => {
      setPrimaryPhotoIndex((prev) => (prev + 1) % GALLERY_PRIMARY_PHOTOS.length);
    }, 3300);
    const topTimer = window.setInterval(() => {
      setTopPhotoIndex((prev) => (prev + 1) % GALLERY_TOP_PHOTOS.length);
    }, 3700);
    const bottomTimer = window.setInterval(() => {
      setBottomPhotoIndex((prev) => (prev + 1) % GALLERY_BOTTOM_PHOTOS.length);
    }, 4100);

    return () => {
      window.clearInterval(backdropTimer);
      window.clearInterval(primaryTimer);
      window.clearInterval(topTimer);
      window.clearInterval(bottomTimer);
    };
  }, []);

  useEffect(() => {
    const card = doraRef.current;
    if (!card || typeof window === 'undefined' || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        card.toggleAttribute('data-in-view', entry.intersectionRatio >= 0.12);
      },
      { threshold: [0, 0.12, 0.5] }
    );
    observer.observe(card);
    return () => observer.disconnect();
  }, []);

  const primaryCity = city.split(',')[0];
  const activeTagline = taglines[taglineIndex % taglines.length];
  const activeBackdrop = HERO_BACKDROP_PHOTOS[backdropIndex % HERO_BACKDROP_PHOTOS.length];

  return (
    <section className={styles.discovery} aria-labelledby="local-heading">
      <div className={styles.heroStage}>
        {/* Full-bleed cross-fading real local store photography backdrop */}
        <div className={styles.backdropWrap} aria-hidden="true">
          {HERO_BACKDROP_PHOTOS.map((photo, idx) => (
            <img
              key={photo.src}
              src={photo.src}
              alt=""
              className={`${styles.backdropPhoto} ${
                idx === backdropIndex ? styles.backdropPhotoActive : ''
              }`}
              loading={idx < 2 ? 'eager' : 'lazy'}
            />
          ))}
          <div className={styles.backdropScrim} />
          <div className={styles.backdropGoldFiligree} />
        </div>

        <div className={styles.heroInner}>
          <div className={styles.copy} lang={lang}>
            <span className={styles.heroEyebrow}>
              <i aria-hidden="true" />
              CURATED LOCAL COMMERCE · {primaryCity.toUpperCase()}
            </span>

            <div className={styles.taglineDeck}>
              <h1
                id="local-heading"
                key={`headline-${lang}-${taglineIndex}`}
                className={styles.taglineSwap}
              >
                {activeTagline.lead}
                <br />
                <em>{activeTagline.gold}</em> {activeTagline.tail}
              </h1>

              <p key={`sub-${lang}-${taglineIndex}`} className={styles.taglineSwapSub}>
                {activeTagline.subtitle}
              </p>

              <div className={styles.taglineDots} role="tablist" aria-label="Needora taglines">
                {taglines.map((item, idx) => (
                  <button
                    key={item.lead}
                    type="button"
                    role="tab"
                    aria-selected={idx === taglineIndex}
                    aria-label={`${item.lead} ${item.gold} ${item.tail}`}
                    className={idx === taglineIndex ? styles.taglineDotActive : styles.taglineDot}
                    onClick={() => setTaglineIndex(idx)}
                  />
                ))}
              </div>
            </div>

            <form
              role="search"
              onSubmit={(event) => {
                event.preventDefault();
                const q = String(new FormData(event.currentTarget).get('q') ?? '').trim();
                router.push('/search?' + new URLSearchParams({ q, city: primaryCity }));
              }}
              className={styles.search}
            >
              <Search aria-hidden="true" size={20} className={styles.searchIcon} />
              <input
                name="q"
                type="search"
                aria-label={t('hero.searchPlaceholder')}
                placeholder={
                  lang === 'en'
                    ? 'Search local boutiques, artisan finds, home experts…'
                    : t('hero.searchPlaceholder')
                }
              />
              <button type="submit" aria-label={t('nav.discover')}>
                <ArrowRight size={20} />
              </button>
            </form>

            <nav className={styles.shortcuts} aria-label={t('nav.discover')}>
              <Link href="/shops">
                <Store />
                {t('nav.shops')}
              </Link>
              <Link href="/services">
                <Wrench />
                {t('nav.services')}
              </Link>
              <Link href="#local-in-motion">
                <Play />
                {t('nav.reels')}
              </Link>
              <Link href="/locations">
                <MapPin />
                {copy.nearby}
              </Link>
            </nav>
          </div>

          {/* Right-side Architectural 3-Frame Cross-Fading Real Photo Gallery */}
          <div className={styles.photoCollage} aria-label="Curated local stores showcase">
            <div className={`${styles.collageCard} ${styles.collagePrimary}`}>
              {GALLERY_PRIMARY_PHOTOS.map((photo, idx) => (
                <img
                  key={photo.src}
                  src={photo.src}
                  alt={photo.alt}
                  className={`${styles.collageImg} ${
                    idx === primaryPhotoIndex ? styles.collageImgActive : ''
                  }`}
                  loading={idx === 0 ? 'eager' : 'lazy'}
                />
              ))}
              <div className={styles.collageCaption}>
                <span>{GALLERY_PRIMARY_PHOTOS[primaryPhotoIndex].area}</span>
                <strong>{GALLERY_PRIMARY_PHOTOS[primaryPhotoIndex].label}</strong>
              </div>
            </div>

            <div className={styles.collageStack}>
              <div className={`${styles.collageCard} ${styles.collageSecondary}`}>
                {GALLERY_TOP_PHOTOS.map((photo, idx) => (
                  <img
                    key={photo.src}
                    src={photo.src}
                    alt={photo.alt}
                    className={`${styles.collageImg} ${
                      idx === topPhotoIndex ? styles.collageImgActive : ''
                    }`}
                    loading={idx === 0 ? 'eager' : 'lazy'}
                  />
                ))}
                <div className={styles.collageCaption}>
                  <span>{GALLERY_TOP_PHOTOS[topPhotoIndex].area}</span>
                  <strong>{GALLERY_TOP_PHOTOS[topPhotoIndex].label}</strong>
                </div>
              </div>

              <div className={`${styles.collageCard} ${styles.collageSecondary}`}>
                {GALLERY_BOTTOM_PHOTOS.map((photo, idx) => (
                  <img
                    key={photo.src}
                    src={photo.src}
                    alt={photo.alt}
                    className={`${styles.collageImg} ${
                      idx === bottomPhotoIndex ? styles.collageImgActive : ''
                    }`}
                    loading={idx === 0 ? 'eager' : 'lazy'}
                  />
                ))}
                <div className={styles.collageCaption}>
                  <span>{GALLERY_BOTTOM_PHOTOS[bottomPhotoIndex].area}</span>
                  <strong>{GALLERY_BOTTOM_PHOTOS[bottomPhotoIndex].label}</strong>
                </div>
              </div>
            </div>

            <div className={styles.sceneTicker}>
              <span>Now featuring · {activeBackdrop.label}</span>
              <div className={styles.scenePips} aria-hidden="true">
                {HERO_BACKDROP_PHOTOS.map((photo, idx) => (
                  <button
                    key={photo.src}
                    type="button"
                    onClick={() => setBackdropIndex(idx)}
                    className={idx === backdropIndex ? styles.scenePipActive : styles.scenePip}
                    aria-label={`Show ${photo.label}`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Dedicated Full-Width Meet Dora 3D Showcase on Warm Porcelain Canvas */}
      <div className={styles.panels}>
        <div ref={doraRef} className={styles.dora} role="region" aria-label={copy.dora}>
          <div className={styles.doraContent}>
            <span className={styles.doraEyebrow}>
              AI LOCAL CONCIERGE · ENGLISH · తెలుగు · हिंदी
            </span>
            <h2 className={styles.doraTitle}>{copy.dora}</h2>
            <p className={styles.guide}>
              {copy.guide} — ask for Needora Gold verified boutiques, authentic neighbourhood
              pricing, or certified doorstep specialists.
            </p>
            <div className={styles.doraPrompts}>
              {['Split AC repair nearby', 'Fresh organic groceries', 'Electronics stores'].map(
                (prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    className={styles.doraPromptChip}
                    onClick={() =>
                      window.dispatchEvent(
                        new CustomEvent('needora_open_dora', { detail: { query: prompt } })
                      )
                    }
                  >
                    {prompt}
                  </button>
                )
              )}
            </div>
            <button
              type="button"
              className={styles.ask}
              aria-haspopup="dialog"
              onClick={() =>
                window.dispatchEvent(new CustomEvent('needora_open_dora', { detail: {} }))
              }
            >
              {copy.ask}
              <ArrowUpRight size={17} />
            </button>
          </div>
          <div className={styles.doraStage} aria-hidden="true">
            <DoraMascot3D compact />
          </div>
        </div>
      </div>

      {/* Separate Full-Width Explore Categories Section Below Meet Dora with Real Photography */}
      {categoriesEnabled && (
        <div className={styles.categoriesBand}>
          <div className={styles.categories}>
            <div className={styles.titleRow}>
              <div>
                <span className={styles.categoriesEyebrow}>CURATED DEPARTMENTS</span>
                <h2>{copy.categories}</h2>
              </div>
              <Link href="/categories" className={styles.viewAllLink}>
                {copy.all}
                <ArrowUpRight size={16} />
              </Link>
            </div>
            <div className={styles.row}>
              <div className={styles.rail} ref={railRef}>
                {NEEDORA_CATEGORIES.map((category, index) => (
                  <Link key={category.name} href={category.href} className={styles.category}>
                    <span className={styles.categoryThumb}>
                      <img
                        src={CATEGORY_PHOTOS[index % CATEGORY_PHOTOS.length]}
                        alt={copy.items[index]}
                        loading="lazy"
                      />
                    </span>
                    <span className={styles.categoryName}>{copy.items[index]}</span>
                  </Link>
                ))}
              </div>
              <button
                type="button"
                className={styles.railNextBtn}
                onClick={() => {
                  const rail = railRef.current;
                  if (!rail) return;
                  const atEnd = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 2;
                  rail.scrollTo({
                    left: atEnd ? 0 : rail.scrollLeft + 0.8 * rail.clientWidth,
                    behavior: 'smooth',
                  });
                }}
                aria-label={copy.more}
              >
                <ChevronRight size={19} />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
