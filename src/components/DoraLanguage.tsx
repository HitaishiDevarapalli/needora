'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Globe } from 'lucide-react';

export const LANGUAGES = [['en', 'English'], ['te', 'తెలుగు'], ['hi', 'हिंदी']] as const;
export type DoraLanguageCode = (typeof LANGUAGES)[number][0];

export default function DoraLanguage({ value, onChange }: { value: DoraLanguageCode; onChange: (code: DoraLanguageCode) => void }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    wrap.current?.querySelector<HTMLElement>('[aria-checked=true]')?.focus();
    const close = (event: PointerEvent) => { if (!wrap.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);
  const shut = () => { setOpen(false); wrap.current?.querySelector('button')?.focus(); };
  return (
    <div
      ref={wrap}
      className="dora-language"
      onKeyDown={(event) => {
        if (!open) return;
        if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); shut(); }
        const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
        if (!step) return;
        event.preventDefault();
        const items = [...(wrap.current?.querySelectorAll<HTMLElement>('[role=menuitemradio]') || [])];
        items[(items.indexOf(document.activeElement as HTMLElement) + step + items.length) % items.length]?.focus();
      }}
    >
      <button type="button" aria-haspopup="menu" aria-expanded={open} aria-label={`Language: ${LANGUAGES.find(([code]) => code === value)?.[1]}`} title="Language" onClick={() => setOpen(!open)}><Globe size={20} /></button>
      {open && (
        <div role="menu" aria-label="Language">
          {LANGUAGES.map(([code, name]) => (
            <button key={code} type="button" role="menuitemradio" aria-checked={value === code} lang={code} onClick={() => { onChange(code); shut(); }}>{name}{value === code && <Check size={17} aria-hidden="true" />}</button>
          ))}
        </div>
      )}
    </div>
  );
}
