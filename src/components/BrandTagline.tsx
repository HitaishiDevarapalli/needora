'use client';
import { useSyncExternalStore } from 'react';
import { useLanguage } from '@/context/LanguageContext';

const lines = {
  en: ['Discover the Good Nearby.', 'A little more local.', 'Good things. Great people. Closer to you.', 'Discover everything around you.'],
  te: ['సమీపంలోని మంచిని కనుగొనండి.', 'మరింత స్థానికంగా.', 'మంచి వస్తువులు. మంచి వ్యక్తులు. మీకు దగ్గరగా.', 'మీ చుట్టూ ఉన్నవన్నీ కనుగొనండి.'],
  hi: ['आस-पास की बेहतरीन चीज़ें खोजें।', 'कुछ और स्थानीय।', 'अच्छी चीज़ें। अच्छे लोग। आपके करीब।', 'अपने आसपास सब कुछ खोजें।'],
};
const listeners = new Set<() => void>();
let index = 0;
let timer: ReturnType<typeof setInterval>;
function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) timer = setInterval(() => {
    index = (index + 1) % 4;
    listeners.forEach(update => update());
  }, 3000);
  return () => { listeners.delete(listener); if (!listeners.size) { clearInterval(timer); index = 0; } };
}
export default function BrandTagline({first, hero=false}: {first?: string; hero?:boolean}) {
  const {lang} = useLanguage();
  const current = useSyncExternalStore(subscribe, () => index, () => 0);
  return <span className={hero ? "brand-taglines brand-taglines-hero" : "brand-taglines"} data-brand-tagline={current}>
    {lines[lang].map((line,i) => <span key={i} aria-hidden={current !== i} style={{visibility:current === i ? 'visible' : 'hidden'}}>
      {hero && i===0 && !first && lang==='en' ? <>Discover the<br/><em>Good</em> Nearby.</> : i === 0 && first ? first : line}
    </span>)}
  </span>;
}

export function TaglineProgress() {
  const current = useSyncExternalStore(subscribe, () => index, () => 0);
  return <div aria-hidden="true" className="brand-tagline-progress">
    {lines.en.map((line,i) => <i key={line} data-active={current === i}/>)}
  </div>;
}
