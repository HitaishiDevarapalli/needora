'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { MapPin, MessageCircle } from 'lucide-react';
import { openDora } from '@/components/ui/Controls';
import { useOnScreen, useReducedMotion } from './hooks';
import LiquidCursor from './LiquidCursor';
import styles from './HomeQuestions.module.css';

const QUESTIONS = [
  ['What is Needora?', 'A place to find shops, services and products near you, and to contact the people behind them directly.'],
  ['How do I list my shop or service?', 'Choose “List your business”, create your account, add your business details and one document. It goes live once our team approves it.'],
  ['How are businesses checked?', 'Every business sends a document such as a PAN card, shop licence or GST certificate, and our team reviews it before the listing appears.'],
  ['Why does Needora ask for my location?', 'To show the closest shops and services first. You can say no and choose your area by hand instead.'],
] as const;

const THINKS = 700;
/** One word every so many milliseconds; the same number is in the CSS. */
const WORD = 70;

/** Tap a question and Dora, sitting on the answer, thinks for a moment and then says it. */
export default function HomeQuestions() {
  const { ref, visible, seen } = useOnScreen<HTMLElement>('-15%');
  const still = useReducedMotion();
  const [at, setAt] = useState(0);
  const [mood, setMood] = useState<'think' | 'talk' | 'wave'>('think');
  useEffect(() => {
    if (!seen || still) return;
    const talk = setTimeout(() => setMood('talk'), THINKS);
    const done = setTimeout(() => setMood('wave'), THINKS + QUESTIONS[at][1].split(' ').length * WORD + 300);
    return () => { clearTimeout(talk); clearTimeout(done); };
  }, [at, seen, still]);
  const pose = still ? 'wave' : mood;

  return (
    <section ref={ref} className={styles.questions} aria-labelledby="questions-title" data-paused={!visible || undefined} data-play={(seen && !still) || undefined}>
      <div className={styles.ask}>
        <h2 id="questions-title">Ask, and Dora answers</h2>
        <ul style={{ '--at': at } as React.CSSProperties}>
          <li className={styles.pin} role="presentation"><MapPin aria-hidden="true" /></li>
          {QUESTIONS.map(([question], index) => (
            <li key={question}>
              <button type="button" aria-pressed={at === index} aria-controls="dora-answer" onClick={() => { if (index !== at) { setAt(index); setMood('think'); } }}>{question}</button>
            </li>
          ))}
        </ul>
      </div>
      <div className={styles.answer} data-pose={pose}>
        <LiquidCursor />
        <span className={styles.dora} aria-hidden="true">
          <span className="dora-film" data-play={pose === 'think' ? 'sitthink' : pose === 'talk' ? 'sittalk' : 'sitwave'} />
        </span>
        <span className={styles.dots} aria-hidden="true"><i /><i /><i /></span>
        {/* Every answer keeps its place, so the panel never changes size. */}
        <div id="dora-answer" className={styles.texts} aria-live="polite">
          {QUESTIONS.map(([question, answer], index) => (
            <p key={question + (at === index)} data-on={at === index || undefined}>
              {answer.split(' ').map((word, place) => <span key={place} style={{ '--n': place } as React.CSSProperties}>{word} </span>)}
            </p>
          ))}
        </div>
        <div className={styles.next}>
          <button type="button" onClick={() => openDora()}><MessageCircle aria-hidden="true" /> Ask something else</button>
          <Link href="/faq">More questions</Link>
        </div>
      </div>
    </section>
  );
}
