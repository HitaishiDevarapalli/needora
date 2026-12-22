'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Armchair,
  ArrowRight,
  ArrowUpRight,
  BedDouble,
  Building2,
  Car,
  ChevronDown,
  Cross,
  Dumbbell,
  GraduationCap,
  HardHat,
  Heart,
  Home,
  KeyRound,
  Landmark,
  LayoutGrid,
  MapPin,
  PartyPopper,
  PawPrint,
  Play,
  Search,
  Sparkles,
  Stethoscope,
  Store,
  Truck,
  Users,
  UtensilsCrossed,
  Wrench,
  Zap,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import { useLanguage, type SupportedLang } from '@/context/LanguageContext';
import { NEEDORA_CATEGORIES } from '@/data/needoraCategories';
import { setStoredCity } from '@/lib/preferences';

const DoraMascot3D = dynamic(() => import('@/components/three/DoraMascot3D'), {
  ssr: false,
});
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
    src: '/images/pillar-shops.webp',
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
    src: '/images/catalog/grocery-organic-basket.webp',
    alt: 'Fresh organic produce and local gourmet provisions',
    label: 'Farm-Fresh Provisions',
    area: 'Same-Day Harvest',
  },
  {
    src: '/images/catalog/dining-dum-biryani.webp',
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

const HERO_CITY_CHOICES = [
  'Nidamanuru, Andhra Pradesh',
  'Vijayawada, Andhra Pradesh',
  'Ramavarapadu, Andhra Pradesh',
  'Benz Circle, Vijayawada',
  'Patamata, Vijayawada',
  'Labbipet, Vijayawada',
];

const GALLERY_PRIMARY_PHOTOS: RealPhotoSlide[] = [
  {
    src: '/images/catalog/fashion-ethnic-wardrobe.jpg',
    alt: 'Handwoven sarees and silk boutique showcase',
    label: 'Vastra Mandir Silks',
    area: 'ORIGINAL LOCAL BOUTIQUE',
  },
  {
    src: '/images/catalog/homedecor-cane-chair.webp',
    alt: 'Artisan woven cane chair in warm wood interior',
    label: 'Kaveri Craft Atelier',
    area: 'HANDCRAFTED INTERIORS',
  },
  {
    src: '/images/catalog/dining-artisan-coffee.jpg',
    alt: 'Specialty roastery and neighbourhood cafe',
    label: 'Amara Artisan Roastery',
    area: 'NEIGHBOURHOOD CAFÉ',
  },
  {
    src: '/images/catalog/grocery-spices-grains.webp',
    alt: 'Aromatic whole spices and gourmet grains',
    label: 'Arkaan Spices & Provisions',
    area: 'ORIGINAL SHOP · VERIFIED',
  },
];

const GALLERY_TOP_PHOTOS: RealPhotoSlide[] = [
  {
    src: '/images/catalog/grocery-spices-grains.webp',
    alt: 'Original local spices and provisions store',
    label: 'Arkaan Spices & Provisions',
    area: 'ORIGINAL SHOP · VERIFIED',
  },
  {
    src: '/images/catalog/dining-dum-biryani.webp',
    alt: 'Authentic royal culinary kitchen',
    label: 'Royal Culinary Kitchens',
    area: 'HERITAGE RECIPES',
  },
  {
    src: '/images/catalog/electronics-headphones.jpg',
    alt: 'Premium audio and electronics retail',
    label: 'Deccan Digital Mart',
    area: 'GENUINE WARRANTY',
  },
  {
    src: '/images/catalog/homedecor-warm-lamp.jpg',
    alt: 'Warm ambient lighting store',
    label: 'Lumen Brass Studio',
    area: 'WARM INTERIORS',
  },
];

const GALLERY_BOTTOM_PHOTOS: RealPhotoSlide[] = [
  {
    src: '/images/catalog/dining-artisan-coffee.jpg',
    alt: 'Warm timber neighbourhood cafe & roastery',
    label: 'Amara Artisan Roastery',
    area: 'NEIGHBOURHOOD CAFÉ',
  },
  {
    src: '/images/catalog/service-beauty-salon.jpg',
    alt: 'Luxury salon and grooming expert',
    label: 'Aurelia Salon & Spa',
    area: 'TRUSTED PROFESSIONALS',
  },
  {
    src: '/images/catalog/fashion-kurta-sneakers.webp',
    alt: 'Contemporary local footwear and apparel store',
    label: 'Vastra Style & Footwear',
    area: 'CURATED COLLECTIONS',
  },
  {
    src: '/images/catalog/pharmacy-skincare-care.jpg',
    alt: 'Trusted neighbourhood pharmacy and skincare',
    label: 'Prana Care & Apothecary',
    area: 'AUTHENTIC ESSENTIALS',
  },
];

const HERO_TAGLINES: Record<SupportedLang, HeroTaglineSlide[]> = {
  en: [
    {
      lead: 'Curated',
      gold: 'Local,',
      tail: 'Crafted Today.',
      subtitle: 'Authentic brick-and-mortar shops, artisan boutiques, and verified doorstep experts — united in warm gold elegance.',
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

interface LandingIconCategory {
  label: string;
  href?: string;
  action?: 'dora';
  badge?: string;
  popular?: boolean;
  color: string;
  bg: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
}

const LANDING_ICON_CATEGORIES: LandingIconCategory[] = [
  { label: 'Restaurants', href: '/search?category=restaurants', color: '#064CD9', bg: '#C7D9FE', icon: UtensilsCrossed },
  { label: 'Home Services', href: '/services?category=home-services', color: '#0B1830', bg: '#F5F8FC', icon: Wrench },
  { label: 'Hotels', href: '/search?category=hotels', color: '#0B1830', bg: '#F5F8FC', icon: Building2 },
  { label: 'Beauty Spa', href: '/search?category=beauty-spa', color: '#2563EB', bg: '#EAF3FF', icon: Sparkles },
  { label: 'Home Decor', href: '/search?category=home-decor', color: '#2563EB', bg: '#DBEAFE', icon: Armchair },
  { label: 'Wedding Planning', href: '/search?category=wedding-planning', color: '#2660D3', bg: '#E8F0FF', icon: Heart },
  { label: 'Education', href: '/search?category=education', color: '#0D3076', bg: '#D1DFFA', icon: GraduationCap },
  { label: 'Rent & Hire', href: '/search?category=rent-hire', color: '#0284C7', bg: '#E0F2FE', icon: KeyRound },
  { label: 'Hospitals', href: '/search?category=hospitals', color: '#2663DC', bg: '#E2EBFE', icon: Cross },
  { label: 'Contractors', href: '/search?category=contractors', color: '#2563EB', bg: '#EAF3FF', icon: HardHat },
  { label: 'Pet Shops', href: '/search?category=pet-shops', color: '#0D3A94', bg: '#CCDCFB', icon: PawPrint },
  { label: 'PG/Hostels', href: '/search?category=pg-hostels', color: '#4F46E5', bg: '#E0E7FF', icon: BedDouble },
  { label: 'Estate Agent', href: '/search?category=real-estate', color: '#0B1830', bg: '#F5F8FC', icon: Home },
  { label: 'Dentists', href: '/search?category=dentists', color: '#0891B2', bg: '#CFDFFE', icon: Stethoscope },
  { label: 'Gym', href: '/search?category=gym', color: '#1645A3', bg: '#DCE7FC', icon: Dumbbell },
  { label: 'Loans', href: '/search?category=loans', color: '#0F3176', bg: '#CCDCFB', icon: Landmark },
  { label: 'Event Organisers', href: '/events', color: '#3A76ED', bg: '#E9F0FE', icon: PartyPopper },
  { label: 'Driving Schools', href: '/search?category=driving-schools', color: '#1D4ED8', bg: '#DBEAFE', icon: Car },
  { label: 'Packers & Movers', href: '/search?category=packers-movers', color: '#0B1830', bg: '#F5F8FC', icon: Truck },
  { label: 'Popular Categories', href: '/categories', popular: true, color: '#FFFFFF', bg: '#0B1830', icon: LayoutGrid },
];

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
  const [cityPickerOpen, setCityPickerOpen] = useState(false);

  const doraRef = useRef<HTMLDivElement | null>(null);
  const cityWrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!cityPickerOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (cityWrapRef.current && !cityWrapRef.current.contains(e.target as Node)) {
        setCityPickerOpen(false);
      }
    };
    document.addEventListener('pointerdown', onOutside);
    return () => document.removeEventListener('pointerdown', onOutside);
  }, [cityPickerOpen]);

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
    }, 3000);
    const primaryTimer = window.setInterval(() => {
      setPrimaryPhotoIndex((prev) => (prev + 1) % GALLERY_PRIMARY_PHOTOS.length);
    }, 3000);
    const topTimer = window.setInterval(() => {
      setTopPhotoIndex((prev) => (prev + 1) % GALLERY_TOP_PHOTOS.length);
    }, 3000);
    const bottomTimer = window.setInterval(() => {
      setBottomPhotoIndex((prev) => (prev + 1) % GALLERY_BOTTOM_PHOTOS.length);
    }, 3000);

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
  const activePrimary = GALLERY_PRIMARY_PHOTOS[primaryPhotoIndex % GALLERY_PRIMARY_PHOTOS.length];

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
              NEEDORA GOLD ATELIER &amp; DIRECTORY · {primaryCity.toUpperCase()}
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
              <div ref={cityWrapRef} className={styles.searchCityWrap}>
                <button
                  type="button"
                  onClick={() => setCityPickerOpen((prev) => !prev)}
                  className={styles.searchCityBtn}
                  aria-expanded={cityPickerOpen}
                  aria-label="Choose neighbourhood"
                >
                  <MapPin size={15} className="text-[#2563EB] shrink-0" />
                  <span>{primaryCity}</span>
                  <ChevronDown size={13} className="opacity-75 shrink-0" />
                </button>
                {cityPickerOpen && (
                  <div className={styles.searchCityMenu} role="listbox" aria-label="Select city or locality">
                    {HERO_CITY_CHOICES.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => {
                          setStoredCity(c);
                          window.dispatchEvent(new Event('needora_city_change'));
                          setCityPickerOpen(false);
                        }}
                        className={`${styles.searchCityOption} ${
                          c.startsWith(primaryCity) ? styles.searchCityOptionActive : ''
                        }`}
                      >
                        <MapPin size={13} />
                        <span>{c}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <span className={styles.searchDivider} aria-hidden="true" />

              <div className={styles.searchField}>
                <Search aria-hidden="true" size={17} className={styles.searchIcon} />
                <input
                  name="q"
                  type="search"
                  aria-label={t('hero.searchPlaceholder')}
                  placeholder={
                    lang === 'en'
                      ? 'Search local shops, silk boutiques, home experts…'
                      : t('hero.searchPlaceholder')
                  }
                />
              </div>

              <button type="submit" className={styles.searchSubmit} aria-label={t('nav.discover')}>
                <span>Explore</span>
                <ArrowUpRight size={15} />
              </button>
            </form>

            <nav className={styles.curatedRow} aria-label={t('nav.discover')}>
              <span className={styles.curatedLabel}>CURATED</span>
              <Link href="/shops">Original Silk Boutiques</Link>
              <Link href="/products?category=grocery">Heritage Spices</Link>
              <Link href="/shops?category=food">Artisan Cafés</Link>
              <Link href="/services">Home Experts</Link>
              <Link href="/explore">Directory</Link>
            </nav>
          </div>

          {/* Right-side Architectural 2+1 Arch Cross-Fading Real Photo Gallery */}
          <div className={styles.photoCollage} aria-label="Curated local stores showcase">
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
              <div className={`${styles.collageCaption} ${styles.collagePrimaryCaption}`}>
                <span>{activePrimary.area}</span>
                <strong>{activePrimary.label}</strong>
                <small>Curated local ateliers, handloom craftsmanship &amp; verified heritage picks.</small>
              </div>
            </div>

            <div className={styles.sceneTicker}>
              <span>
                {String((primaryPhotoIndex % GALLERY_PRIMARY_PHOTOS.length) + 1).padStart(2, '0')} /{' '}
                {String(GALLERY_PRIMARY_PHOTOS.length).padStart(2, '0')} · {activePrimary.label}
              </span>
              <div className={styles.scenePips} aria-hidden="true">
                {GALLERY_PRIMARY_PHOTOS.map((photo, idx) => (
                  <button
                    key={photo.src}
                    type="button"
                    onClick={() => setPrimaryPhotoIndex(idx)}
                    className={idx === primaryPhotoIndex ? styles.scenePipActive : styles.scenePip}
                    aria-label={`Show ${photo.label}`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Hero Bottom Trust Metrics + Explore Reels Bar (Pure White + Warm Champagne Accent) */}
      <div className="mx-auto mt-5 w-[min(calc(100%-2*clamp(20px,3.6vw,64px)),1440px)] grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#0B1830]/15 bg-[#EAEFFA]/70 px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white border border-[#0B1830]/15 text-[#0B1830]">
              <Store size={19} />
            </span>
            <div>
              <p className="text-base font-extrabold text-[#334155] leading-tight">10K+</p>
              <p className="text-xs text-[#64748B]">Local Businesses</p>
            </div>
          </div>
          <div className="hidden sm:block h-8 w-px bg-[#0B1830]/15" />
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white border border-[#0B1830]/15 text-[#0B1830]">
              <Users size={19} />
            </span>
            <div>
              <p className="text-base font-extrabold text-[#334155] leading-tight">1M+</p>
              <p className="text-xs text-[#64748B]">Happy Users</p>
            </div>
          </div>
          <div className="hidden sm:block h-8 w-px bg-[#0B1830]/15" />
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white border border-[#0B1830]/15 text-[#2563EB]">
              <Zap size={19} />
            </span>
            <div>
              <p className="text-sm font-extrabold text-[#334155] leading-tight">Instant Access</p>
              <p className="text-xs text-[#64748B]">Nearby &amp; Trusted</p>
            </div>
          </div>
        </div>

        <Link
          href="/reels"
          className="lg:col-span-5 group flex items-center justify-between gap-4 rounded-2xl border border-[#0B1830]/15 bg-white px-5 py-3.5 transition-all hover:border-[#2563EB] hover:shadow-[0_14px_28px_-20px_rgba(11, 24, 48,0.28)]"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0B1830] text-[#EAF3FF] group-hover:bg-[#2563EB] group-hover:text-white transition-colors">
              <Play size={16} fill="currentColor" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#334155] truncate">Explore Reels</p>
              <p className="text-xs text-[#64748B] truncate">Discover products &amp; services</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <img
              src="/images/catalog/electronics-headphones.jpg"
              alt="Product reels preview"
              className="h-11 w-14 rounded-lg object-cover border border-[#0B1830]/15"
            />
            <img
              src="/images/catalog/service-beauty-salon.jpg"
              alt="Service reels preview"
              className="h-11 w-14 rounded-lg object-cover border border-[#0B1830]/15"
            />
            <ArrowRight size={18} className="text-[#0B1830] group-hover:translate-x-1 group-hover:text-[#2563EB] transition-all" />
          </div>
        </Link>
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
                <span className={styles.categoriesEyebrow}>— CURATED DEPARTMENTS</span>
                <h2>
                  Explore <em className="italic text-[#2563EB]">Categories</em>
                </h2>
              </div>
              <Link href="/categories" className={styles.viewAllLink}>
                {copy.all}
                <ArrowUpRight size={16} />
              </Link>
            </div>
            <div className={styles.iconCategoryGrid}>
              {LANDING_ICON_CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                const inner = (
                  <>
                    <span
                      className={`${styles.iconCategoryBox} ${
                        cat.popular ? styles.iconCategoryBoxPopular : ''
                      }`}
                    >
                      <Icon size={24} strokeWidth={2} />
                    </span>
                    <span className={styles.iconCategoryLabel}>{cat.label}</span>
                    {cat.badge && (
                      <span className={styles.iconCategoryBadge}>
                        <span className={styles.iconCategoryBadgeDot} aria-hidden="true" />
                        {cat.badge}
                      </span>
                    )}
                  </>
                );

                if (cat.action === 'dora') {
                  return (
                    <button
                      key={cat.label}
                      type="button"
                      onClick={() =>
                        window.dispatchEvent(new CustomEvent('needora_open_dora', { detail: {} }))
                      }
                      className={`group ${styles.iconCategoryTile}`}
                    >
                      {inner}
                    </button>
                  );
                }

                return (
                  <Link
                    key={cat.label}
                    href={cat.href || '/categories'}
                    className={`group ${styles.iconCategoryTile}`}
                  >
                    {inner}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
