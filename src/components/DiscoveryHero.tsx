'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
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

const HERO_TAGLINES: Record<SupportedLang, HeroTaglineSlide[]> = {
  en: [
    {
      lead: 'Discover the',
      gold: 'Good',
      tail: 'Nearby.',
      subtitle: 'Your local world — smarter, easier, closer.',
    },
    {
      lead: 'Trusted Shops,',
      gold: 'Zero',
      tail: 'Commission.',
      subtitle: 'Connect directly with verified neighbourhood stores & real deals.',
    },
    {
      lead: 'Local Experts,',
      gold: 'Booked',
      tail: 'in Seconds.',
      subtitle: 'Background-checked home technicians with live arrival slots.',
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
    guide: 'Your AI local assistant',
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
  const railRef = useRef<HTMLDivElement | null>(null);
  const doraRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const timer = window.setInterval(() => {
      setTaglineIndex((prev) => (prev + 1) % taglines.length);
    }, 3000);
    return () => window.clearInterval(timer);
  }, [taglines.length]);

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

  return (
    <section className={styles.discovery} aria-labelledby="local-heading">
      <div className={styles.hero}>
        <div className={styles.city} aria-hidden="true">
          <Image
            src="/images/needora-city.webp"
            alt=""
            width={1920}
            height={800}
            unoptimized
            priority
          />
          <div className={styles.radar}>
            <i />
            <i />
            <b />
          </div>
          <div className={styles.orbit}>
            <span>
              <i />
              <i />
            </span>
          </div>
          <span className={styles.light} />
        </div>

        <div className={styles.copy} lang={lang}>
          <div className={styles.taglineDeck}>
            <h1 id="local-heading" key={`headline-${lang}-${taglineIndex}`} className={styles.taglineSwap}>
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
            <Search aria-hidden="true" size={22} />
            <input
              name="q"
              type="search"
              aria-label={t('hero.searchPlaceholder')}
              placeholder={
                lang === 'en'
                  ? 'Find shops, products, services'
                  : t('hero.searchPlaceholder')
              }
            />
            <button type="submit" aria-label={t('nav.discover')}>
              <ArrowRight size={23} />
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
      </div>

      {/* Dedicated Full-Width Meet Dora 3D Showcase */}
      <div className={styles.panels}>
        <div
          ref={doraRef}
          className={styles.dora}
          role="region"
          aria-label={copy.dora}
        >
          <div className={styles.doraContent}>
            <span className={styles.doraBadge}>AI LOCAL CONCIERGE · EN · తెలుగు · हिंदी</span>
            <h2 className={styles.doraTitle}>{copy.dora}</h2>
            <p className={styles.guide}>
              {copy.guide} — ask for verified shops, instant prices, or home technicians nearby.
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

      {/* Separate Full-Width Explore Categories Section Below Meet Dora */}
      {categoriesEnabled && (
        <div className={styles.categoriesBand}>
          <div className={styles.categories}>
            <div className={styles.titleRow}>
              <div>
                <span className={styles.categoriesEyebrow}>BROWSE BY NEED</span>
                <h2>{copy.categories}</h2>
              </div>
              <Link href="/categories">
                {copy.all}
                <ArrowUpRight size={16} />
              </Link>
            </div>
            <div className={styles.row}>
              <div className={styles.rail} ref={railRef}>
                {NEEDORA_CATEGORIES.map((category, index) => (
                  <Link key={category.name} href={category.href} className={styles.category}>
                    <span className={styles.glass}>
                      <span
                        className={styles.object}
                        aria-hidden="true"
                        style={{
                          backgroundPosition: `${((index % 4) * 100) / 3}% ${100 * Math.floor(index / 4)}%`,
                        }}
                      />
                    </span>
                    {copy.items[index]}
                  </Link>
                ))}
              </div>
              <button
                type="button"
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
