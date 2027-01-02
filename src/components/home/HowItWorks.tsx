'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, MapPin, MessageCircle, Phone, Search, Send, ShoppingBag, Store, Wrench } from 'lucide-react';
import InstallButton from '../app/InstallButton';
import { useOnScreen, useReducedMotion } from './hooks';
import styles from './HowItWorks.module.css';

type Step = readonly [title: string, detail: string, view: 'area' | 'search' | 'compare' | 'contact' | 'order' | 'book'];
const SHORT: readonly Step[] = [
  ['Search', 'Type what you need and choose your area.', 'search'],
  ['Compare', 'See distance, reviews, prices and opening hours where the business has shared them.', 'compare'],
  ['Contact', 'Send an enquiry, call or WhatsApp the business directly.', 'contact'],
];
const FULL: readonly Step[] = [
  ['Set your area', 'Allow your location or choose an area, and the closest businesses come first.', 'area'],
  ['Search', 'Look for a shop, a product or a service, or browse by category.', 'search'],
  ['Compare', 'Check photos, prices, reviews and opening hours where the business has shared them.', 'compare'],
  ['Contact', 'Send an enquiry, call or WhatsApp the business directly.', 'contact'],
  ['Order from shops', 'Add products to your cart and follow your order from your account.', 'order'],
  ['Book services', 'Ask for a visit from a beauty parlour, tutor, hospital or other local professional.', 'book'],
];
const RESULTS = [
  ['A', 'Hair cut and spa', '0.8 km', '₹499', 'Open now'],
  ['B', 'Facial and clean-up', '1.4 km', '₹349', 'Open now'],
  ['C', 'Party makeup', '2.1 km', '₹599', 'Opens at 10 am'],
] as const;
const LOOKING_FOR = 'Beauty parlour';

/** The steps, played on a phone: three with the app to download on the home page, all six on the page of their own, which brings its own heading. */
export default function HowItWorks({ full = false }: { full?: boolean }) {
  const STEPS = full ? FULL : SHORT;
  const { ref, visible } = useOnScreen<HTMLElement>('-15%');
  const still = useReducedMotion();
  const [step, setStep] = useState(0);
  const [held, setHeld] = useState(false);
  const phone = useRef<HTMLDivElement>(null);
  const view = STEPS[step][2];
  const moving = visible && !still && !held;
  useEffect(() => {
    if (!moving) return;
    const timer = setTimeout(() => setStep((now) => (now + 1) % STEPS.length), 4600);
    return () => clearTimeout(timer);
  }, [moving, step, STEPS.length]);

  return (
    <section
      ref={ref} className={full ? `${styles.section} ${styles.full}` : styles.section} aria-labelledby="how-title" data-moving={moving || undefined} data-paused={!visible || undefined}
      onPointerMove={(event) => {
        // The phone turns a little towards the cursor.
        if (still || event.pointerType !== 'mouse' || !phone.current) return;
        const box = event.currentTarget.getBoundingClientRect();
        phone.current.style.setProperty('--turn', String((event.clientX - box.left) / box.width - 0.5));
        phone.current.style.setProperty('--lean', String((event.clientY - box.top) / box.height - 0.5));
      }}
    >
      <div className={styles.words}>
        {!full && <h2 id="how-title">How Needora works</h2>}
        <ol onPointerMove={(event) => { if (event.pointerType === 'mouse' && (event.movementX || event.movementY)) setHeld(true); }} onPointerLeave={() => setHeld(false)}>
          {STEPS.map(([title, detail], index) => (
            <li key={title} data-on={index === step || undefined}>
              <button type="button" aria-pressed={index === step} onClick={() => setStep(index)}>{title}</button>
              <div><p>{detail}</p></div>
              <span className={styles.time} aria-hidden="true"><i key={String(index === step)} /></span>
            </li>
          ))}
        </ol>
        {!full && <div className={styles.app}>
          <h3>Get the Needora app</h3>
          <p>Free. Download the Android file (APK), or add Needora to an iPhone or computer.</p>
          <InstallButton />
        </div>}
      </div>

      <div className={styles.scene} aria-hidden="true">
        <div ref={phone} className={styles.phone}>
          <div className={styles.screen}>
            <p className={styles.bar}><MapPin /> Your area</p>
            {view === 'area' || view === 'order' || view === 'book' ? <p className={styles.name}>{view === 'area' ? <><MapPin /> Where are you?</> : view === 'order' ? <><ShoppingBag /> Your cart</> : <><Wrench /> Book a visit</>}</p> : <p className={styles.field}><Search /><span key={String(view === 'search')} className={styles.typing} style={{ '--letters': LOOKING_FOR.length } as React.CSSProperties}>{LOOKING_FOR}</span></p>}
            {full && <div className={styles.view} data-on={view === 'area' || undefined}>
              <svg className={styles.town} viewBox="0 0 232 250" fill="none">
                <path d="M-5 60C60 44 110 88 240 62M-5 168C70 150 150 196 240 160M60 -5C44 80 84 150 62 255M168 -5C186 70 150 170 176 255" stroke="#fff" strokeWidth="9" />
                {[0, 1, 2].map((ring) => <circle key={ring} className={styles.ring} style={{ '--ring': ring } as React.CSSProperties} cx="116" cy="126" r="86" stroke="#0B7268" strokeWidth="2" />)}
                {[[52, 84], [186, 96], [70, 196], [172, 204]].map(([x, y], index) => <g key={x} className={styles.shop} style={{ '--n': 900 + index * 220 } as React.CSSProperties}><circle cx={x} cy={y} r="13" fill="#fff" /><circle cx={x} cy={y} r="6" fill="#7FA8A0" /></g>)}
                <g className={styles.drop}><path d="M116 130C112 120 95 106 95 88A21 21 0 1 1 137 88C137 106 120 120 116 130Z" fill="#0B7268" /><circle cx="116" cy="88" r="8.5" fill="#fff" /></g>
              </svg>
              <p className={`${styles.item} ${styles.found}`}><Check /><b>Area found</b><span>12 places near you</span></p>
            </div>}
            <div className={styles.view} data-on={view === 'search' || undefined}>
              {['Parlour near me', 'Bridal makeup', 'Hair spa price', 'Facial offers', 'Mehndi artist'].map((line) => <p key={line} className={styles.idea}><Search />{line}<ArrowUpRight /></p>)}
              <p className={styles.near}>People also look for</p>
              <div className={styles.chips}>{['Restaurant', 'Hospital', 'Banners', 'Tuition', 'Mobiles'].map((word) => <span key={word}>{word}</span>)}</div>
            </div>
            <div className={styles.view} data-on={view === 'compare' || undefined}>
              <svg className={styles.map} viewBox="0 0 232 128" fill="none">
                <path d="M-5 96C40 88 62 108 104 92S180 40 240 52M38 -5C46 40 30 72 44 133M150 -5C140 30 168 74 158 133M-5 34C60 44 120 14 240 18" stroke="#fff" strokeWidth="7" />
                <path className={styles.way} pathLength={1} d="M43 98C64 101 84 100 104 92C124 84 140 70 154 62" stroke="#0B7268" strokeWidth="3.5" strokeLinecap="round" />
                <circle cx="43" cy="98" r="6" fill="#0B7268" stroke="#fff" strokeWidth="3" />
                {[[154, 58, 'A'], [202, 40, 'B'], [90, 26, 'C']].map(([x, y, name]) => <g key={name} transform={`translate(${x} ${y})`}><path d="M0 5C-2 1 -10 -7 -10 -15A10 10 0 1 1 10 -15C10 -7 2 1 0 5Z" fill={name === 'A' ? '#0B7268' : '#7FA8A0'} /><text y="-11" textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff">{name}</text></g>)}
              </svg>
              {RESULTS.map(([letter, name, far, price, open], index) => (
                <div key={name} className={styles.result} data-best={index === 0 || undefined}>
                  <p><b>{letter}. {name}</b><span>{far} · {open}</span><strong>{price}</strong></p>
                </div>
              ))}
            </div>
            <div className={styles.view} data-on={view === 'contact' || undefined}>
              <div className={styles.calls}><span><Phone />Call</span><span><MessageCircle />WhatsApp</span></div>
              <p className={styles.mine}>Can I come for a haircut today?</p>
              <p className={styles.theirs}>Yes, 5 pm is free.</p>
              <p className={styles.mine}>Great, see you then.</p>
              <p className={styles.write}>Send enquiry <Send /></p>
            </div>
            {full && <div className={styles.view} data-on={view === 'order' || undefined}>
              <p className={styles.item}><Store /><b>Chicken biryani</b><span>1 full</span><strong>₹320</strong></p>
              <p className={styles.item}><Store /><b>Paneer roll</b><span>1 plate</span><strong>₹145</strong></p>
              <p className={styles.pay}>Place order <b>₹465</b></p>
              <ol className={styles.track}>{['Order placed', 'Packed', 'On the way', 'Delivered'].map((word) => <li key={word}><i><Check /></i>{word}</li>)}</ol>
            </div>}
            {full && <div className={styles.view} data-on={view === 'book' || undefined}>
              <p className={styles.item}><Wrench /><b>Bridal makeup</b><span>At your home</span><strong>₹199</strong></p>
              <div className={styles.days}>{['Mon 4', 'Tue 5', 'Wed 6'].map((day, index) => <span key={day} data-pick={index === 1 || undefined}>{day}</span>)}</div>
              <div className={styles.days}>{['10 am', '2 pm', '5 pm'].map((hour, index) => <span key={hour} data-pick={index === 2 || undefined}>{hour}</span>)}</div>
              <p className={styles.pay}>Ask for a visit</p>
              <p className={`${styles.item} ${styles.found}`}><Check /><b>Visit confirmed</b><span>Tuesday at 5 pm</span></p>
            </div>}
          </div>
        </div>
      </div>
    </section>
  );
}
