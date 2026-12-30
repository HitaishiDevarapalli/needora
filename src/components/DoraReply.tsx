'use client';

import { Fragment, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from './home/hooks';

function Rich({ text }: { text: string }) {
  return text.split(/(\*\*[^*\n]+\*\*)/g).map((part, index) =>
    part.startsWith('**') && part.endsWith('**') && part.length > 4 ? <strong key={index}>{part.slice(2, -2)}</strong> : <Fragment key={index}>{part}</Fragment>
  );
}

/** One of Dora's answers. A new answer is written out word by word. */
export default function DoraReply({ text, typing, onTyped }: { text: string; typing: boolean; onTyped: () => void }) {
  const instant = useReducedMotion();
  const words = text.split(/(?<=\s)/);
  const total = words.length;
  const [shown, setShown] = useState(0);
  const line = useRef<HTMLParagraphElement>(null);
  const done = useRef(onTyped);
  useEffect(() => { done.current = onTyped; });

  useEffect(() => {
    if (!typing) return;
    if (instant || shown >= total) {
      done.current();
      return;
    }
    // Long answers write faster, so none takes more than about four seconds.
    const timer = setTimeout(() => setShown((now) => now + Math.ceil(total / 90)), 45);
    const body = line.current?.closest('.dora-body');
    if (body && body.scrollHeight - body.scrollTop - body.clientHeight < 90) body.scrollTop = body.scrollHeight;
    return () => clearTimeout(timer);
  }, [typing, instant, shown, total]);

  if (!typing) return <p><Rich text={text} /></p>;
  let part = words.slice(0, shown).join('');
  // Close a bold phrase that is only half written.
  if ((part.match(/\*\*/g)?.length || 0) % 2) part = `${part.trimEnd()}**`;
  return (
    <>
      <p className="sr-only">{text}</p>
      <p ref={line} aria-hidden="true"><Rich text={part} /><i className="dora-caret" /></p>
    </>
  );
}
