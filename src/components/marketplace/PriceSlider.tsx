'use client';
import { useState } from 'react';

const STEPS = [0, 50, 100, 200, 300, 500, 750, 1000, 1500, 2000, 3000, 5000, 7500, 10000, 15000, 20000, 30000, 40000, 50000, 75000, 1e5, 1.5e5, 2e5, 3e5, 5e5, 7.5e5, 1e6, 1.5e6, 2e6, 3e6, 5e6, 7.5e6, 1e7];
const last = STEPS.length - 1;
/** ₹1,500, ₹2.5 lakh, ₹1 crore. A price that isn't round stays in full. */
function rupees(value: number) {
  for (const [size, name] of [[1e7, 'crore'], [1e5, 'lakh']] as const) if (value >= size && Number.isInteger(Math.round((value / size) * 1e6) / 1e4)) return `₹${value / size} ${name}`;
  return `₹${value.toLocaleString('en-IN')}`;
}
/** Reads what was typed: 1500, 1,500, 2 lakh, 1.5cr. Null when there is no number in it. */
function readPrice(text: string) {
  const match = /(\d+(?:\.\d+)?)\s*(k|thousand|l|lac|lakh|lakhs|lacs|cr|crore|crores)?\b/i.exec(text.replace(/[,₹]/g, ''));
  if (!match) return null;
  const size = { k: 1e3, t: 1e3, l: 1e5, c: 1e7 }[(match[2] || '')[0]?.toLowerCase() as 'k'] || 1;
  return Math.min(1e9, Math.round(Number(match[1]) * size));
}
/** Half the width of a label, in percent of the line where it is narrowest. */
const halfOf = (text: string) => Math.max(3, text.length) * 2.1 + 5;

/** The price over a handle, which can also be typed. */
function Price({ label, shown, left, onType }: { label: string; shown: string; left: number; onType: (value: number) => void }) {
  const [typed, setTyped] = useState<string | null>(null);
  const text = typed ?? shown;
  return (
    <input
      aria-label={label} title="You can type here, for example 2 lakh" autoComplete="off" value={text} style={{ left: `${left}%`, width: `${Math.max(3, text.length)}ch` }}
      onFocus={(event) => { const box = event.currentTarget; requestAnimationFrame(() => box.select()); }}
      onChange={(event) => setTyped(event.target.value.slice(0, 14))}
      onBlur={() => { if (typed !== null && typed !== shown) onType(readPrice(typed) ?? 0); setTyped(null); }}
      onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }}
    />
  );
}

/** One line with two handles, from nothing to ₹1 crore and above. Small prices get as much of the line as big ones, because most things are cheap. */
export default function PriceSlider({ from, to, onChange }: { from: string; to: string; onChange: (from: string, to: string) => void }) {
  const placeOf = (value: number) => STEPS.reduce((best, step, index) => (step <= value ? index : best), 0);
  const low = from ? Math.min(placeOf(Number(from)), last - 1) : 0;
  const high = to ? Math.max(placeOf(Number(to)), low + 1) : last;
  const text = (index: number, none: number) => (index === none ? '' : String(STEPS[index]));
  const left = (low / last) * 100, right = (high / last) * 100;
  // The labels stay over their handles until they would touch or run off the line.
  const lowText = rupees(Number(from) || 0), highText = to ? rupees(Number(to)) : `${rupees(STEPS[last])}+`;
  // The labels sit over their handles, but stay inside the line and off each other.
  const a = halfOf(lowText), b = halfOf(highText), apart = a + b + 1;
  let first = Math.max(a, left), second = Math.min(100 - b, right);
  if (second - first < apart) {
    first = Math.min(100 - b - apart, Math.max(a, (first + second - apart) / 2));
    second = first + apart;
  }
  return (
    <fieldset className="price-range">
      <legend>Price range</legend>
      <div className="price-labels">
        <Price label="Lowest price in rupees" shown={lowText} left={first} onType={(value) => onChange(value ? String(value) : '', to && Number(to) < value ? '' : to)} />
        <Price label="Highest price in rupees" shown={highText} left={second} onType={(value) => onChange(value && Number(from) > value ? '' : from, value ? String(value) : '')} />
      </div>
      <div className="price-line" style={{ '--from': `${left}%`, '--to': `${right}%` } as React.CSSProperties}>
        <input type="range" min={0} max={last} value={low} aria-label="Lowest price" aria-valuetext={rupees(STEPS[low])} style={{ zIndex: low > last / 2 ? 2 : 1 }} onChange={(event) => onChange(text(Math.min(Number(event.target.value), high - 1), 0), to)} />
        <input type="range" min={0} max={last} value={high} aria-label="Highest price" aria-valuetext={high === last ? 'Any price' : rupees(STEPS[high])} style={{ zIndex: 1 }} onChange={(event) => onChange(from, text(Math.max(Number(event.target.value), low + 1), last))} />
      </div>
    </fieldset>
  );
}
