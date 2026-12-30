import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import styles from './Home.module.css';

const QUESTIONS = [
  ['What is Needora?', 'A place to find shops, services and products near you, and to contact the people behind them directly.'],
  ['How do I list my shop or service?', 'Choose “List your business”, create your account, add your business details and one document. It goes live once our team approves it.'],
  ['How are businesses checked?', 'Every business sends a document such as a PAN card, shop licence or GST certificate, and our team reviews it before the listing appears.'],
  ['Why does Needora ask for my location?', 'To show the closest shops and services first. You can say no and choose your area by hand instead.'],
] as const;

export default function HomeQuestions() {
  return (
    <section className={`${styles.section} ${styles.questions}`} aria-labelledby="questions-title">
      <h2 id="questions-title">Frequently asked questions</h2>
      {QUESTIONS.map(([question, answer]) => (
        <details key={question} name="home-questions">
          <summary>{question}<ChevronDown size={18} aria-hidden="true" /></summary>
          <p>{answer}</p>
        </details>
      ))}
      <Link className={styles.more} href="/faq">More questions</Link>
    </section>
  );
}
