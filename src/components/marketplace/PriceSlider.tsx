'use client';
import { useState } from 'react';

const STEPS = [0, 50, 100, 200, 300, 500, 750, 1000, 1500, 2000, 3000, 5000, 7500, 10000, 15000, 20000, 30000, 40000, 50000, 75000, 100000, 150000, 200000, 300000, 500000, 1000000, 2500000, 5000000, 10000000];
const rupees = (value: number) => `₹${value.toLocaleString('en-IN')}`;
/** Labels narrower than this, in percent of the line, would lie on each other. */
const APART = 46;

/** The price over a handle, which can also be typed. */
function Price({ label, shown, left, onType }: { label: string; shown: string; left: number; onType: (value: string) => void }) {
  const [typed, setTyped] = useState<string | null>(null);
  const text = typed ?? shown;
  return (
    <input
      inputMode="numeric" aria-label={label} value={text} style={{ left: `${left}%`, width: `${Math.max(3, text.length)}ch` }}
      onFocus={(event) => { const box = event.currentTarget; requestAnimationFrame(() => box.select()); }}
      onChange={(event) => setTyped(event.target.value.replace(/\D/g, '').slice(0, 9))}
      onBlur={() => { if (typed !== null && typed !== shown.replace(/\D/g, '')) onType(typed); setTyped(null); }}
      onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }}
    />
  );
}

/** One line with two handles. Small prices get as much of the line as big ones, because most things are cheap. */
export default function PriceSlider({ highest, from, to, onChange }: { /** The dearest thing on the page. */ highest: number; from: string; to: string; onChange: (from: string, to: string) => void }) {
  const end = Math.max(5, STEPS.findIndex((step) => step >= highest));
  const steps = STEPS.slice(0, (highest > STEPS[STEPS.length - 1] ? STEPS.length - 1 : end) + 1);
  const last = steps.length - 1;
  const placeOf = (value: number) => Math.max(0, steps.reduce((best, step, index) => (step <= value ? index : best), 0));
  const low = from ? Math.min(placeOf(Number(from)), last - 1) : 0;
  const high = to ? Math.max(placeOf(Number(to)), low + 1) : last;
  const text = (index: number, none: number) => (index === none ? '' : String(steps[index]));
  const left = (low / last) * 100, right = (high / last) * 100;
  // The labels stay over their handles until they would touch or run off the line.
  let first = Math.max(16, left), second = Math.min(84, right);
  if (second - first < APART) {
    const middle = Math.min(84 - APART / 2, Math.max(16 + APART / 2, (first + second) / 2));
    first = middle - APART / 2;
    second = middle + APART / 2;
  }
  return (
    <fieldset className="price-range">
      <legend>Price range</legend>
      <div className="price-labels">
        <Price label="Lowest price in rupees" shown={rupees(Number(from) || 0)} left={first} onType={(value) => onChange(Number(value) ? value : '', to && Number(to) < Number(value) ? '' : to)} />
        <Price label="Highest price in rupees" shown={to ? rupees(Number(to)) : `${rupees(steps[last])}${highest > steps[last] ? '+' : ''}`} left={second} onType={(value) => onChange(Number(value) && Number(from) > Number(value) ? '' : from, Number(value) ? value : '')} />
      </div>
      <div className="price-line" style={{ '--from': `${left}%`, '--to': `${right}%` } as React.CSSProperties}>
        <input type="range" min={0} max={last} value={low} aria-label="Lowest price" aria-valuetext={rupees(steps[low])} style={{ zIndex: low > last / 2 ? 2 : 1 }} onChange={(event) => onChange(text(Math.min(Number(event.target.value), high - 1), 0), to)} />
        <input type="range" min={0} max={last} value={high} aria-label="Highest price" aria-valuetext={rupees(steps[high])} style={{ zIndex: 1 }} onChange={(event) => onChange(from, text(Math.max(Number(event.target.value), low + 1), last))} />
      </div>
    </fieldset>
  );
}
