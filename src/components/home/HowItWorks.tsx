import { MessageCircle, Search, Store } from 'lucide-react';
import styles from './Home.module.css';

const STEPS = [
  [Search, 'Search', 'Type what you need and choose your area.'],
  [Store, 'Compare', 'See distance, reviews, prices and opening hours where the business has shared them.'],
  [MessageCircle, 'Contact', 'Send an enquiry, call or WhatsApp the business directly.'],
] as const;

export default function HowItWorks() {
  return (
    <section className={styles.section} aria-labelledby="how-title">
      <div className={styles.heading}>
        <h2 id="how-title">How Needora works</h2>
      </div>
      <ol className={styles.steps}>
        {STEPS.map(([Icon, title, detail]) => (
          <li key={title}>
            <Icon size={26} strokeWidth={1.6} aria-hidden="true" />
            <h3>{title}</h3>
            <p>{detail}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
