'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, MapPin, MessageCircle, Phone, Search, Send } from 'lucide-react';
import InstallButton from '../app/InstallButton';
import { useOnScreen, useReducedMotion } from './hooks';
import styles from './HowItWorks.module.css';

const STEPS = [
  ['Search', 'Type what you need and choose your area.'],
  ['Compare', 'See distance, reviews, prices and opening hours where the business has shared them.'],
  ['Contact', 'Send an enquiry, call or WhatsApp the business directly.'],
] as const;
const RESULTS = [
  ['A', 'AC repair', '0.8 km', '₹499', 'Open now'],
  ['B', 'AC cooling check', '1.4 km', '₹349', 'Open now'],
  ['C', 'AC service', '2.1 km', '₹599', 'Opens at 10 am'],
] as const;
const LOOKING_FOR = 'AC repair';

/** The three steps, played on a phone, with the app to download beside it. */
export default function HowItWorks() {
  const { ref, visible } = useOnScreen<HTMLElement>('-15%');
  const still = useReducedMotion();
  const [step, setStep] = useState(0);
  const [held, setHeld] = useState(false);
  const phone = useRef<HTMLDivElement>(null);
  const moving = visible && !still && !held;
  useEffect(() => {
    if (!moving) return;
    const timer = setTimeout(() => setStep((now) => (now + 1) % STEPS.length), 4600);
    return () => clearTimeout(timer);
  }, [moving, step]);

  return (
    <section
      ref={ref} className={styles.section} aria-labelledby="how-title" data-moving={moving || undefined} data-paused={!visible || undefined}
      onPointerMove={(event) => {
        // The phone turns a little towards the cursor.
        if (still || event.pointerType !== 'mouse' || !phone.current) return;
        const box = event.currentTarget.getBoundingClientRect();
        phone.current.style.setProperty('--turn', String((event.clientX - box.left) / box.width - 0.5));
        phone.current.style.setProperty('--lean', String((event.clientY - box.top) / box.height - 0.5));
      }}
    >
      <div className={styles.words}>
        <h2 id="how-title">How Needora works</h2>
        <ol onPointerMove={(event) => { if (event.pointerType === 'mouse' && (event.movementX || event.movementY)) setHeld(true); }} onPointerLeave={() => setHeld(false)}>
          {STEPS.map(([title, detail], index) => (
            <li key={title} data-on={index === step || undefined}>
              <button type="button" aria-pressed={index === step} onClick={() => setStep(index)}>{title}</button>
              <div><p>{detail}</p></div>
              <span className={styles.time} aria-hidden="true"><i key={String(index === step)} /></span>
            </li>
          ))}
        </ol>
        <div className={styles.app}>
          <h3>Get the Needora app</h3>
          <p>Free. Download the Android file (APK), or add Needora to an iPhone or computer.</p>
          <InstallButton />
        </div>
      </div>

      <div className={styles.scene} aria-hidden="true">
        <div ref={phone} className={styles.phone}>
          <div className={styles.screen}>
            <p className={styles.bar}><MapPin /> Your area</p>
            <p className={styles.field}><Search /><span key={String(step === 0)} className={styles.typing} style={{ '--letters': LOOKING_FOR.length } as React.CSSProperties}>{LOOKING_FOR}</span></p>
            <div className={styles.view} data-on={step === 0 || undefined}>
              {['AC repair near me', 'AC gas filling', 'AC installation', 'AC service cost', 'AC shops'].map((line) => <p key={line} className={styles.idea}><Search />{line}<ArrowUpRight /></p>)}
              <p className={styles.near}>People also look for</p>
              <div className={styles.chips}>{['Electrician', 'Plumber', 'Salon', 'Cleaning', 'Tailor'].map((word) => <span key={word}>{word}</span>)}</div>
            </div>
            <div className={styles.view} data-on={step === 1 || undefined}>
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
            <div className={styles.view} data-on={step === 2 || undefined}>
              <div className={styles.calls}><span><Phone />Call</span><span><MessageCircle />WhatsApp</span></div>
              <p className={styles.mine}>Can you come and check my AC today?</p>
              <p className={styles.theirs}>Yes. I can be there at 5 pm.</p>
              <p className={styles.mine}>Great, see you then.</p>
              <p className={styles.write}>Send enquiry <Send /></p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
