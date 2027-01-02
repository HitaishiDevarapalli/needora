import type { Size } from '@/lib/picturePaint';

/** Words on a picture: their letters, colours and effects, and how they are drawn. */
export type Effect = 'none' | 'shadow' | 'outline' | 'box' | 'neon' | 'deep';
export interface WordLook { font: string; colour: string; /** The box, the outline or the side of 3D letters. */ second: string; effect: Effect; caps: boolean }
export interface Words extends WordLook { id: number; text: string; /** The middle, in parts of the frame. */ x: number; y: number; size: number; turn: number; align: 'left' | 'center' | 'right' }
/** Where the words lie on the frame, in frame pixels, so they can be tapped. */
export interface WordsPlace { id: number; x: number; y: number; wide: number; high: number; turn: number }

/** Everything in public/fonts. `r` is a small file with the rupee sign, where the letters come without it. */
const FONTS_ = [
  ['needora', 'Needora', ''], ['poppins', 'Modern', 'dr'], ['anton', 'Poster', 'r'], ['bebas-neue', 'Tall', 'r'], ['playfair-display', 'Elegant', 'r'], ['abril-fatface', 'Magazine', ''],
  ['lobster', 'Lobster', 'r'], ['pacifico', 'Brush', 'r'], ['dancing-script', 'Script', 'r'], ['great-vibes', 'Wedding', 'r'], ['caveat', 'Handwriting', 'r'], ['permanent-marker', 'Marker', ''],
  ['righteous', 'Retro', ''], ['bungee', 'Signboard', 'r'], ['fredoka', 'Friendly', ''], ['cinzel', 'Royal', ''],
  ['ramabhadra', 'రామభద్ర', 't'], ['ravi-prakash', 'రవి ప్రకాష్', 't'], ['lakki-reddy', 'లక్కి రెడ్డి', 't'], ['timmana', 'తిమ్మన', 't'],
  ['baloo-2', 'बालू', 'dr'], ['rozha-one', 'रोझा', 'dr'], ['yatra-one', 'यात्रा', 'dr'], ['kalam', 'कलम', 'dr'],
] as const;
export const FONTS: { id: string; name: string }[] = FONTS_.map(([id, name]) => ({ id, name }));
export const familyOf = (font: string) => (font === 'needora' ? 'inherit' : `"words-${font}", var(--font-sans)`);

let added = false;
/** Tells the browser where the letters are. It fetches each one only when it is first shown. */
export function addFonts() {
  if (added) return;
  added = true;
  for (const [id, , parts] of FONTS_) {
    if (id === 'needora') continue;
    const add = (file: string, unicodeRange: string) => document.fonts.add(new FontFace(`words-${id}`, `url(/fonts/${file}.woff2)`, { unicodeRange, display: 'swap' }));
    add(id, 'U+0000-02FF, U+2000-206F, U+2122');
    if (parts.includes('r')) add(`${id}-rupee`, 'U+20B9');
    if (parts.includes('t')) add(`${id}-script`, 'U+0C00-0C7F, U+200C-200D, U+25CC');
    if (parts.includes('d')) add(`${id}-script`, 'U+0900-097F, U+200C-200D, U+25CC');
  }
}

const fontOf = (words: WordLook, size: number) => {
  const own = getComputedStyle(document.body).fontFamily;
  return `${words.font === 'needora' ? '700 ' : ''}${size}px ${words.font === 'needora' ? '' : `"words-${words.font}", `}${own}`;
};
const shown = (words: Words) => (words.caps ? words.text.toLocaleUpperCase() : words.text).trim();
/** Waits until the letters that these words need are here. Only their own font is asked for: one missing fallback would make the browser give up on all. */
export const fontsReady = (list: Words[]) => {
  addFonts();
  return Promise.all(list.filter((words) => words.font !== 'needora').map((words) => document.fonts.load(`40px "words-${words.font}"`, shown(words) || 'A').catch(() => [])));
};

export const COLOURS = ['#FFFFFF', '#0C2422', '#0B7268', '#6FDCC4', '#1FB592', '#2F7DF6', '#22C7E8', '#7C4DFF', '#FF5DA2', '#E5383B', '#FF7A33', '#FFD23F', '#F6E7C8', '#8C5A3C'];
export const EFFECTS: [Effect, string][] = [['none', 'Plain'], ['shadow', 'Shadow'], ['outline', 'Outline'], ['box', 'Box'], ['neon', 'Neon'], ['deep', '3D']];
/** Ready-made styles. The words are only a start, for when nothing has been typed yet. */
export const DESIGNS: (WordLook & { name: string; text: string })[] = [
  { name: 'Needora', text: 'New in our shop', font: 'needora', colour: '#FFFFFF', second: '#0B7268', effect: 'box', caps: false },
  { name: 'Big sale', text: 'Big sale', font: 'anton', colour: '#FFFFFF', second: '#E5383B', effect: 'box', caps: true },
  { name: 'Neon', text: 'Open now', font: 'pacifico', colour: '#6FDCC4', second: '#0B7268', effect: 'neon', caps: false },
  { name: '3D offer', text: '50% off', font: 'bungee', colour: '#FFD23F', second: '#E5383B', effect: 'deep', caps: true },
  { name: 'Elegant', text: 'New collection', font: 'playfair-display', colour: '#FFFFFF', second: '#0C2422', effect: 'shadow', caps: false },
  { name: 'Wedding', text: 'With love', font: 'great-vibes', colour: '#F6E7C8', second: '#0C2422', effect: 'shadow', caps: false },
  { name: 'Sticker', text: 'Fresh today', font: 'fredoka', colour: '#1FB592', second: '#FFFFFF', effect: 'outline', caps: false },
  { name: 'Retro', text: 'Weekend special', font: 'righteous', colour: '#FF7A33', second: '#F6E7C8', effect: 'outline', caps: false },
  { name: 'Royal', text: 'Grand opening', font: 'cinzel', colour: '#F6E7C8', second: '#0C2422', effect: 'box', caps: true },
  { name: 'Note', text: 'See you soon!', font: 'caveat', colour: '#0C2422', second: '#FFFFFF', effect: 'box', caps: false },
  { name: 'Festive', text: 'Happy festival', font: 'lobster', colour: '#FF5DA2', second: '#FFFFFF', effect: 'outline', caps: false },
  { name: 'Telugu', text: 'శుభాకాంక్షలు', font: 'ramabhadra', colour: '#FFD23F', second: '#0B7268', effect: 'deep', caps: false },
  { name: 'Hindi', text: 'शुभकामनाएँ', font: 'yatra-one', colour: '#FFFFFF', second: '#7C4DFF', effect: 'deep', caps: false },
];

/** Draws every piece of writing on a see-through sheet as big as the frame, and says where each one lies. */
export function writeWords(sheet: HTMLCanvasElement, frame: Size, list: Words[]): WordsPlace[] {
  sheet.width = frame.width;
  sheet.height = frame.height;
  const pen = sheet.getContext('2d')!;
  return list.filter((words) => words.text.trim()).map((words) => {
    let size = Math.min(frame.width, frame.height * 0.8) * (0.03 + (words.size / 100) ** 1.4 * 0.24);
    const most = frame.width * 0.9;
    pen.font = fontOf(words, size);
    const lines: string[] = [];
    for (const part of shown(words).split('\n')) {
      let line = '';
      for (const word of part.split(/\s+/)) {
        const longer = line ? `${line} ${word}` : word;
        if (line && pen.measureText(longer).width > most) { lines.push(line); line = word; } else line = longer;
      }
      lines.push(line);
    }
    let widest = Math.max(...lines.map((line) => pen.measureText(line).width), 1);
    // One long word can't be split, so it gets smaller.
    if (widest > most) { size *= most / widest; widest = most; pen.font = fontOf(words, size); }
    // Every alphabet sits differently on its line, so the real height of the letters is used.
    const ink = pen.measureText(lines.join(' '));
    const up = ink.actualBoundingBoxAscent, down = ink.actualBoundingBoxDescent;
    const step = Math.max(size * 1.12, (up + down) * 1.1);
    const wide = widest + size * 0.8, high = (lines.length - 1) * step + up + down + size * 0.5;
    const x = words.x * frame.width, y = words.y * frame.height;
    pen.save();
    pen.translate(x, y);
    pen.rotate((words.turn * Math.PI) / 180);
    pen.textAlign = words.align;
    pen.textBaseline = 'alphabetic';
    pen.lineJoin = 'round';
    const left = words.align === 'left' ? -widest / 2 : words.align === 'right' ? widest / 2 : 0;
    const each = (write: (line: string, x: number, y: number) => void, dx = 0, dy = 0) => lines.forEach((line, index) => write(line, left + dx, (index - (lines.length - 1) / 2) * step + (up - down) / 2 + dy));
    const fill = (line: string, dx: number, dy: number) => pen.fillText(line, dx, dy);
    const glow = (colour: string, blur: number, drop = 0) => { pen.shadowColor = colour; pen.shadowBlur = blur; pen.shadowOffsetY = drop; };
    if (words.effect === 'box') {
      pen.fillStyle = words.second;
      pen.beginPath();
      pen.roundRect(-wide / 2, -high / 2, wide, high, Math.min(high / 2, size * 0.28));
      pen.fill();
    } else if (words.effect === 'outline') {
      pen.strokeStyle = words.second;
      pen.lineWidth = size * 0.2;
      glow('rgba(3,26,26,.35)', size * 0.16, size * 0.05);
      each((line, dx, dy) => pen.strokeText(line, dx, dy));
      glow('transparent', 0);
    } else if (words.effect === 'deep') {
      pen.fillStyle = words.second;
      const deep = Math.max(3, Math.round(size * 0.09));
      for (let i = deep; i > 0; i -= 1) each(fill, i * 0.8, i);
    } else if (words.effect === 'neon') {
      pen.fillStyle = words.colour;
      for (const blur of [1.1, 0.55, 0.22]) { glow(words.colour, size * blur); each(fill); }
    } else if (words.effect === 'shadow') glow('rgba(3,26,26,.75)', size * 0.28, size * 0.06);
    pen.fillStyle = words.colour;
    each(fill);
    if (words.effect === 'neon') {
      // The middle of a neon tube is nearly white.
      glow('transparent', 0);
      pen.globalAlpha = 0.72;
      pen.fillStyle = '#fff';
      each(fill);
    }
    pen.restore();
    return { id: words.id, x, y, wide, high, turn: words.turn };
  });
}
