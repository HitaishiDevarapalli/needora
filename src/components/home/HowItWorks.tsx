'use client';

import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { Check, MessageCircle, Phone, Search } from 'lucide-react';
import { useReducedMotion } from './hooks';
import styles from './Home.module.css';

export default function HowItWorks() {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 75%', 'end 65%'] });
  const drawn = useTransform(scrollYProgress, [0, 1], ['0%', '100%']);
  return (
    <section ref={ref} className={styles.section} aria-labelledby="how-title">
      <div className={styles.heading}>
        <h2 id="how-title">From “I need” to “I’m on my way”</h2>
      </div>
      <div className={styles.route} aria-hidden="true">
        <motion.i style={{ width: reduced ? '100%' : drawn }}>
          <img src="/images/categories/autorick.webp" alt="" width={92} height={92} loading="lazy" />
        </motion.i>
      </div>
      <ol className={styles.steps}>
        <li>
          <div className={styles.vignette} aria-hidden="true">
            <span className={styles.typed}><Search size={18} /> AC repair near me</span>
          </div>
          <h3>Search what you need</h3>
          <p>Type it, say it, or pick a building on the hill.</p>
        </li>
        <li>
          <div className={styles.vignette} aria-hidden="true">
            {(['electronics', 'home', 'auto'] as const).map((k) => <img key={k} src={`/images/categories/${k}.webp`} alt="" loading="lazy" data-match={k === 'home' || undefined} />)}
            <img className={styles.dropPin} src="/images/categories/pin.webp" alt="" loading="lazy" />
          </div>
          <h3>Discover suitable nearby options</h3>
          <p>See distance, reviews, prices and opening hours where the business has shared them.</p>
        </li>
        <li>
          <div className={styles.vignette} aria-hidden="true">
            <span className={styles.bubble}>Can you come at 5?</span>
            <span className={styles.bubble}><Check size={15} /> Yes, see you then</span>
            <span className={styles.connect}><Phone size={17} /><MessageCircle size={17} /></span>
          </div>
          <h3>Connect directly with businesses</h3>
          <p>Send an enquiry, call or WhatsApp. No middleman in the conversation.</p>
        </li>
      </ol>
    </section>
  );
}
