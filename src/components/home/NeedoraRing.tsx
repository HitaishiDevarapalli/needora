'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BadgePercent, Briefcase, CalendarDays, MessageCircle, MessagesSquare, Clapperboard, Pause, Play, ShoppingBag, Store, Wrench } from 'lucide-react';
import NeedoraLogo from '@/components/NeedoraLogo';
import { openDora } from '../ui/Controls';
import styles from './NeedoraRing.module.css';

const BENEFITS = [
  { icon: Store, short: 'Shops', title: 'Find shops around you', text: 'See what is close by, with address, phone number and directions.', href: '/shops', action: 'See shops' },
  { icon: Wrench, short: 'Services', title: 'Book a home service', text: 'Electricians, plumbers, AC repair and more. Pick a date and time that suits you.', href: '/services', action: 'See services' },
  { icon: ShoppingBag, short: 'Products', title: 'Order from local shops', text: 'Look through their products, see prices and add what you like to your cart.', href: '/products', action: 'See products' },
  { icon: Briefcase, short: 'Jobs', title: 'Find a job near you', text: 'See who is hiring in local shops and services, and apply to them directly.', href: '/jobs', action: 'Find jobs' },
  { icon: MessagesSquare, short: 'Contact', title: 'Talk to the business directly', text: 'Call, use WhatsApp or send an enquiry. Nobody stands in between.', href: '/shops', action: 'Choose a shop' },
  { icon: MessageCircle, short: 'Dora', title: 'Ask Dora in your language', text: 'Type or speak in English, Telugu or Hindi, and Dora looks it up for you.', href: '', action: 'Ask Dora' },
  { icon: Clapperboard, short: 'Reels', title: 'Watch before you visit', text: 'Short videos made by the shops and service providers themselves.', href: '/reels', action: 'Watch reels' },
  { icon: BadgePercent, short: 'Offers', title: 'Catch local offers', text: 'Discounts from shops near you, on one page.', href: '/offers', action: 'See offers' },
  { icon: CalendarDays, short: 'Events', title: 'Go to local events', text: 'Find out what is happening nearby and register for it.', href: '/events', action: 'See events' },
];

/** What Needora is good for, going round its pin. The text follows the lit tile. */
export default function NeedoraRing() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [seen, setSeen] = useState(false);
  const [held, setHeld] = useState(false);
  const section = useRef<HTMLElement>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setPaused(true);
    const watcher = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting), { threshold: 0.2 });
    if (section.current) watcher.observe(section.current);
    return () => watcher.disconnect();
  }, []);

  const moving = seen && !paused && !held;
  useEffect(() => {
    if (!moving) return;
    const timer = setInterval(() => setActive((now) => (now + 1) % BENEFITS.length), 4000);
    return () => clearInterval(timer);
  }, [moving]);

  const shown = BENEFITS[active];
  return (
    <section ref={section} className={styles.section} aria-labelledby="ring-title">
      <div className={styles.inner}>
        <div className={styles.words}>
          <h2 id="ring-title">What you can do with Needora</h2>
          <div key={active} className={styles.shown}>
            <h3>{shown.title}</h3>
            <p>{shown.text}</p>
            {shown.href
              ? <Link href={shown.href}>{shown.action} <ArrowRight aria-hidden="true" /></Link>
              : <button type="button" onClick={() => openDora()}>{shown.action} <ArrowRight aria-hidden="true" /></button>}
          </div>
        </div>
        <div
          className={styles.ring} data-moving={moving}
          onPointerEnter={(event) => event.pointerType === 'mouse' && setHeld(true)} onPointerLeave={() => setHeld(false)}
          onFocus={(event) => event.target.matches(':focus-visible') && setHeld(true)} onBlur={() => setHeld(false)}
        >
          <span className={styles.path} aria-hidden="true" />
          <span className={styles.core}><NeedoraLogo variant="white" size="lg" /></span>
          <ul>
            {BENEFITS.map(({ icon: Icon, short, title }, index) => (
              <li key={short} style={{ '--at': `${(index * 360) / BENEFITS.length}deg` } as React.CSSProperties}>
                <button type="button" aria-label={title} aria-pressed={active === index} onClick={() => { setActive(index); setPaused(true); }}>
                  <Icon aria-hidden="true" /><span>{short}</span>
                </button>
              </li>
            ))}
          </ul>
          <button type="button" className={styles.pause} onClick={() => setPaused(!paused)} aria-label={paused ? 'Start the movement' : 'Stop the movement'}>{paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}</button>
        </div>
      </div>
    </section>
  );
}
