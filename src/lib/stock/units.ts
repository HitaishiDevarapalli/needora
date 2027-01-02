import type { DoraLanguage } from '@/lib/dora-i18n';

/** The units shops count in. Grams, quintals, dozens and millilitres are turned into these. */
export const STOCK_UNITS = ['piece', 'kg', 'litre', 'bag', 'box', 'carton', 'packet', 'bottle'] as const;
export type StockUnit = typeof STOCK_UNITS[number];

export const UNIT_WORDS: Record<DoraLanguage, Record<StockUnit, string>> = {
  en: { piece: 'pieces', kg: 'kg', litre: 'litres', bag: 'bags', box: 'boxes', carton: 'cartons', packet: 'packets', bottle: 'bottles' },
  te: { piece: 'పీసులు', kg: 'కిలోలు', litre: 'లీటర్లు', bag: 'బస్తాలు', box: 'బాక్సులు', carton: 'కార్టన్లు', packet: 'ప్యాకెట్లు', bottle: 'బాటిళ్లు' },
  hi: { piece: 'पीस', kg: 'किलो', litre: 'लीटर', bag: 'बोरी', box: 'डिब्बे', carton: 'कार्टन', packet: 'पैकेट', bottle: 'बोतल' },
};
export const ONE_UNIT: Record<DoraLanguage, Record<StockUnit, string>> = {
  en: { piece: 'piece', kg: 'kg', litre: 'litre', bag: 'bag', box: 'box', carton: 'carton', packet: 'packet', bottle: 'bottle' },
  te: { piece: 'పీసు', kg: 'కిలో', litre: 'లీటర్', bag: 'బస్తా', box: 'బాక్సు', carton: 'కార్టన్', packet: 'ప్యాకెట్', bottle: 'బాటిల్' },
  hi: { piece: 'पीस', kg: 'किलो', litre: 'लीटर', bag: 'बोरी', box: 'डिब्बा', carton: 'कार्टन', packet: 'पैकेट', bottle: 'बोतल' },
};

/** What people say, as the start of a word, and how much of a stock unit it is. */
const SPOKEN: [RegExp, StockUnit, number][] = [
  [/^(quintals?|qtls?|క్వింటా|క్వింట|कुंतल|क्विंटल|कुंटल)/, 'kg', 100],
  [/^(tonnes?|tons?|టన్ను|टन)$/, 'kg', 1000],
  [/^(grams?|gms?|gm|g|గ్రా|ग्राम)/, 'kg', 0.001],
  [/^(kgs?|kilolu|kilos?|kilograms?|కిలో|కేజీ|కెజి|किलो|केजी)/, 'kg', 1],
  [/^(ml|millilit|మిల్లీ|मिली)/, 'litre', 0.001],
  [/^(lit(re|er)s?|ltrs?|l|లీటర|లీటరు|लीटर|लिटर)/, 'litre', 1],
  [/^(dozens?|dz|డజ|दर्जन)/, 'piece', 12],
  [/^(bags?|sacks?|basta|bastalu|sanchi|bori|boriyan|బస్తా|బ్యాగ|సంచి|సంచు|మూట|बोरी|बोरि|बोरा|बोरे|बैग|कट्टा|कट्टे)/, 'bag', 1],
  [/^(cartons?|కార్టన|कार्टन|कार्टून)/, 'carton', 1],
  [/^(box(es)?|peti|petti|బాక్స|పెట్టె|డబ్బా|డబ్బాలు|बॉक्स|डिब्ब|पेटी|पेटि)/, 'box', 1],
  [/^(packets?|packs?|pkts?|ప్యాకె|పాకె|ప్యాకు|पैकेट|पैक|पाकिट)/, 'packet', 1],
  [/^(bottles?|బాటి|సీసా|बोतल)/, 'bottle', 1],
  [/^(pieces?|pcs?|pc|nos?|units?|items?|పీసు|పీస్|ముక్క|पीस|नग)/, 'piece', 1],
];
/** Short forms that are only a unit when they are the whole word: "g", "l", "gm". */
const WHOLE = new Set(['g', 'l', 'gm', 'ml', 'pc', 'no', 'dz']);

export function readUnit(word: string): { unit: StockUnit; factor: number } | null {
  const text = word.toLowerCase().normalize('NFC');
  for (const [rule, unit, factor] of SPOKEN) {
    const found = text.match(rule)?.[0];
    if (!found) continue;
    // English words must match in full, so "packing" or "literally" is not a unit.
    if (/^[a-z]+$/.test(text) && found !== text) continue;
    if (WHOLE.has(found) && found !== text) continue;
    return { unit, factor };
  }
  return null;
}

export interface StockItem {
  id: string; name: string; price: number | null; quantity: number | null;
  unit: StockUnit | null; packs: Partial<Record<StockUnit, number>>; low: number | null; image?: string | null;
}

export const tidy = (value: number) => Math.round(value * 1000) / 1000;
/** Nobody has to set a level for the warning to work. */
export const LOW_BY_DEFAULT = 5;
export const lowLevel = (item: Pick<StockItem, 'low'>) => item.low ?? LOW_BY_DEFAULT;
export const isLow = (item: Pick<StockItem, 'low' | 'quantity'>) => item.quantity !== null && item.quantity <= lowLevel(item);

/**
 * A spoken amount in the unit the product is counted in. `ask` comes back when only the owner knows
 * the answer: how many kilos are in one bag of this rice.
 */
export function toStock(item: Pick<StockItem, 'unit' | 'packs'> | null, quantity: number, spoken: string | null, sizes: Partial<Record<StockUnit, number>> = {}):
  { quantity: number; unit: StockUnit } | { ask: { one: StockUnit; of: StockUnit } } {
  const said = spoken ? readUnit(spoken) : null;
  const counted = item?.unit || null;
  if (!said) return { quantity: tidy(quantity), unit: counted || 'piece' };
  const amount = quantity * said.factor;
  if (!counted || counted === said.unit) return { quantity: tidy(amount), unit: said.unit };
  const size = sizes[said.unit] || item?.packs[said.unit];
  return size ? { quantity: tidy(amount * size), unit: counted } : { ask: { one: said.unit, of: counted } };
}

export function amount(quantity: number, unit: StockUnit | null, lang: DoraLanguage) {
  const words = quantity === 1 ? ONE_UNIT : UNIT_WORDS;
  return `${quantity.toLocaleString('en-IN', { maximumFractionDigits: 3 })} ${words[lang][unit || 'piece']}`;
}
