'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BadgePercent, Briefcase, CalendarDays, Clapperboard, MessageCircle, Phone, ShoppingBag, Store, Wrench } from 'lucide-react';
import { openDora } from '../ui/Controls';
import LiquidCursor from './LiquidCursor';
import LiquidIcon from './LiquidIcon';
import { useOnScreen, useReducedMotion } from './hooks';
import styles from './RollingWords.module.css';

const BENEFITS = [
  { icon: Store, say: 'find a shop', title: 'Find shops around you', text: 'See what is close by, with address, phone number and directions.', href: '/shops', action: 'See shops' },
  { icon: Wrench, say: 'book a service', title: 'Book a local service', text: 'Hospitals, beauty parlours, tuition and more. Pick a date and time that suits you.', href: '/services', action: 'See services' },
  { icon: ShoppingBag, say: 'order from shops', title: 'Order from local shops', text: 'Look through their products, see prices and add what you like to your cart.', href: '/products', action: 'See products' },
  { icon: Briefcase, say: 'get a job', title: 'Find a job near you', text: 'See who is hiring in local shops and services, and apply to them directly.', href: '/jobs', action: 'Find jobs' },
  { icon: Phone, say: 'call the owner', title: 'Talk to the business directly', text: 'Call, use WhatsApp or send an enquiry. Nobody stands in between.', href: '/shops', action: 'Choose a shop' },
  { icon: MessageCircle, say: 'ask Dora', title: 'Ask Dora in your language', text: 'Type or speak in English, Telugu or Hindi, and Dora looks it up for you.', href: '', action: 'Ask Dora' },
  { icon: Clapperboard, say: 'watch reels', title: 'Watch before you visit', text: 'Short videos made by the shops and service providers themselves.', href: '/reels', action: 'Watch reels' },
  { icon: BadgePercent, say: 'catch an offer', title: 'Catch local offers', text: 'Discounts from shops near you, on one page.', href: '/offers', action: 'See offers' },
  { icon: CalendarDays, say: 'go to an event', title: 'Go to local events', text: 'Find out what is happening nearby and register for it.', href: '/events', action: 'See events' },
];

const COUNT = BENEFITS.length;
const ICONS = BENEFITS.map((item) => item.icon);

/** What Needora is good for: a line of big words that rolls, and liquid silver that takes the shape of each. */
export default function RollingWords() {
  const { ref, visible } = useOnScreen<HTMLElement>('-10%');
  const still = useReducedMotion();
  // Counts on for ever, so the roll never winds back.
  const [at, setAt] = useState(0);
  const [held, setHeld] = useState(false);
  const [chosen, setChosen] = useState(false);
  const pull = useRef<{ y: number; at: number } | null>(null);
  const active = ((at % COUNT) + COUNT) % COUNT;
  const shown = BENEFITS[active];
  const moving = visible && !still && !held && !chosen;

  useEffect(() => {
    if (!moving) return;
    const timer = setInterval(() => { if (!document.hidden) setAt((now) => now + 1); }, 3400);
    return () => clearInterval(timer);
  }, [moving]);
  const choose = (to: number) => { setChosen(true); setAt(to); };

  return (
    <section ref={ref} className={styles.section} aria-labelledby="pin-title">
      <LiquidCursor />
      <div className={styles.inner}>
        <LiquidIcon icons={ICONS} active={active} visible={visible} />
        <div className={styles.words}>
          <h2 id="pin-title">With Needora you can</h2>
          <div
            className={styles.roll} role="group" aria-label="What you can do"
            onPointerLeave={() => { setHeld(false); pull.current = null; }}
            onFocus={(event) => event.target.matches(':focus-visible') && setHeld(true)} onBlur={() => setHeld(false)}
            onPointerDown={(event) => { if (event.pointerType === 'mouse') pull.current = { y: event.clientY, at }; }}
            onPointerMove={(event) => {
              // A page scrolled under a resting mouse doesn't count.
              if (event.pointerType === 'mouse' && (event.movementX || event.movementY)) setHeld(true);
              if (!pull.current) return;
              const to = pull.current.at - Math.round((event.clientY - pull.current.y) / 56);
              if (to !== at) choose(to);
            }}
            onPointerUp={() => { pull.current = null; }}
            onKeyDown={(event) => {
              const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
              if (step) { event.preventDefault(); choose(at + step); }
            }}
          >
            {BENEFITS.map((item, index) => {
              // The shortest way round from the line in the middle.
              let away = index - active;
              if (away > COUNT / 2) away -= COUNT;
              if (away < -COUNT / 2) away += COUNT;
              return (
                <button key={item.say} type="button" aria-pressed={away === 0} tabIndex={Math.abs(away) > 2 ? -1 : undefined} data-far={Math.abs(away) > 2 || undefined} style={{ '--away': away, '--far': Math.abs(away) } as React.CSSProperties} onClick={() => choose(at + away)}>{item.say}</button>
              );
            })}
          </div>
          <div key={active} className={styles.shown}>
            <p>{shown.text}</p>
            {shown.href
              ? <Link href={shown.href}>{shown.action} <ArrowRight aria-hidden="true" /></Link>
              : <button type="button" onClick={() => openDora()}>{shown.action} <ArrowRight aria-hidden="true" /></button>}
          </div>
        </div>
      </div>
    </section>
  );
}
