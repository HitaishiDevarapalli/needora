'use client';

import { useEffect, useRef, useState } from 'react';
import { AlignCenter, AlignLeft, AlignRight, CaseUpper, Copy, Plus, Trash2 } from 'lucide-react';
import { COLOURS, DESIGNS, EFFECTS, FONTS, familyOf, fontsReady, writeWords, type WordLook, type Words } from '@/lib/pictureWords';
import styles from './MediaEditor.module.css';

type Part = 'write' | 'designs' | 'font' | 'colour' | 'effect';
const PARTS: [Part, string][] = [['write', 'Write'], ['designs', 'Designs'], ['font', 'Font'], ['colour', 'Colour'], ['effect', 'Effects']];
/** More than this would hide the picture. */
const MOST = 8;
const ALIGN = [['left', 'Left', AlignLeft], ['center', 'Middle', AlignCenter], ['right', 'Right', AlignRight]] as const;

/** New writing comes a little above the last one, so it doesn't lie on top of it. */
export function newWords(all: Words[], from: Partial<Words> = {}): Words {
  const last = all[all.length - 1];
  return { text: '', size: 45, turn: 0, align: 'center', font: 'needora', colour: '#FFFFFF', second: '#0B7268', effect: 'box', caps: false, x: 0.5, ...from, y: last ? (last.y > 0.3 ? last.y - 0.16 : 0.8) : 0.78, id: Math.max(0, ...all.map((item) => item.id)) + 1 };
}

/** A design drawn the same way as on the picture. */
function Sample({ design }: { design: (typeof DESIGNS)[number] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let live = true;
    const words: Words = { ...design, id: 1, x: 0.5, y: 0.5, size: 60, turn: 0, align: 'center' };
    const draw = () => { if (live && canvas.current) writeWords(canvas.current, { width: 264, height: 330 }, [words]); };
    void fontsReady([words]).then(draw);
    return () => { live = false; };
  }, [design]);
  return <canvas ref={canvas} aria-hidden="true" />;
}

/** Everything for writing on a picture: several pieces of text, ready designs, fonts, colours and effects. */
export default function WordTools({ words, chosen, slider, onChoose, onChange }: {
  words: Words[]; chosen: number; onChoose: (id: number) => void; onChange: (words: Words[]) => void;
  slider: (label: string, value: number, low: number, high: number, step: number, shown: string, change: (value: number) => void) => React.ReactNode;
}) {
  const [part, setPart] = useState<Part>('write');
  const box = useRef<HTMLTextAreaElement>(null);
  const now = words.find((item) => item.id === chosen);
  const add = (from?: Partial<Words>) => { const made = newWords(words, from); onChange([...words, made]); onChoose(made.id); return made; };
  const set = (next: Partial<Words>) => { if (now) onChange(words.map((item) => (item === now ? { ...item, ...next } : item))); else add(next); };
  const remove = () => { const rest = words.filter((item) => item !== now); onChange(rest); onChoose(rest[rest.length - 1]?.id || 0); };
  const use = ({ text, name: _, ...look }: (typeof DESIGNS)[number]) => set({ ...look, ...(now?.text.trim() ? {} : { text }) } as Partial<Words>);
  const swatches = (title: string, key: 'colour' | 'second') => (
    <div className={styles.colours} role="group" aria-label={title}>
      <span>{title}</span>
      <div>
        {COLOURS.map((colour) => <button key={colour} type="button" aria-label={colour} aria-pressed={now?.[key] === colour} style={{ background: colour }} onClick={() => set({ [key]: colour })} />)}
        <label title="Any colour"><input type="color" aria-label={`${title}: any colour`} value={now?.[key] || '#ffffff'} onChange={(event) => set({ [key]: event.target.value })} /></label>
      </div>
    </div>
  );
  const second = now && ({ box: 'Box colour', outline: 'Outline colour', deep: '3D colour' } as Partial<Record<WordLook['effect'], string>>)[now.effect];

  return (
    <>
      <div className={styles.parts} role="group" aria-label="Text tools">{PARTS.map(([id, name]) => <button key={id} type="button" aria-pressed={part === id} onClick={() => setPart(id)}>{name}</button>)}</div>
      {part === 'write' && (
        <>
          <textarea ref={box} rows={2} maxLength={120} placeholder="Type your words, for example: 20% off this week" aria-label="Words on the picture" value={now?.text || ''} onChange={(event) => set({ text: event.target.value })} />
          <div className={styles.chips}>
            <button type="button" disabled={words.length >= MOST} onClick={() => { add(); box.current?.focus(); }}><Plus aria-hidden="true" /> Add text</button>
            {now?.text && <button type="button" disabled={words.length >= MOST} onClick={() => add(now)}><Copy aria-hidden="true" /> Copy</button>}
            {now && <button type="button" onClick={remove}><Trash2 aria-hidden="true" /> Remove</button>}
          </div>
          {slider('Size', Math.round(now?.size ?? 45), 0, 100, 1, String(Math.round(now?.size ?? 45)), (size) => set({ size }))}
          {slider('Turn', Math.round(now?.turn ?? 0), -180, 180, 1, `${Math.round(now?.turn ?? 0)}°`, (turn) => set({ turn }))}
          <p className={styles.hint}>Tap words on the picture to choose them, and drag to move them. Pull the corner to make them bigger or turn them.</p>
        </>
      )}
      {part === 'designs' && <div className={styles.row}>{DESIGNS.map((design) => <button key={design.name} type="button" className={styles.design} aria-label={design.name} onClick={() => use(design)}><Sample design={design} /></button>)}</div>}
      {part === 'font' && <div className={styles.row}>{FONTS.map((font) => <button key={font.id} type="button" className={styles.font} aria-pressed={now?.font === font.id} style={{ fontFamily: familyOf(font.id) }} onClick={() => set({ font: font.id })}>{font.name}</button>)}</div>}
      {part === 'colour' && <>{swatches('Letters', 'colour')}{second && swatches(second, 'second')}</>}
      {part === 'effect' && (
        <>
          <div className={styles.chips} role="group" aria-label="Effect">{EFFECTS.map(([id, name]) => <button key={id} type="button" aria-pressed={now?.effect === id} onClick={() => set({ effect: id })}>{name}</button>)}</div>
          <div className={styles.chips} role="group" aria-label="Lines">
            {ALIGN.map(([id, name, Icon]) => <button key={id} type="button" aria-label={name} title={name} aria-pressed={now?.align === id} onClick={() => set({ align: id })}><Icon aria-hidden="true" /></button>)}
            <button type="button" aria-pressed={Boolean(now?.caps)} onClick={() => set({ caps: !now?.caps })}><CaseUpper aria-hidden="true" /> Capitals</button>
          </div>
        </>
      )}
    </>
  );
}
