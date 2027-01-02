import { readUnit, type StockItem } from './units';

/** Turns what a shopkeeper said, in English, Telugu, Hindi or a mix, into stock changes or a question. */
export type Move = 'in' | 'out' | 'set';
export interface SpokenChange { productId: string | null; name: string; move: Move; quantity: number; unit: string | null; price: number | null; /** "10 bags of 50 kg": what one holds. */ size?: number }
export type Question = 'have' | 'low' | 'order' | 'sold';
export type Understood =
  | { kind: 'changes'; changes: SpokenChange[] }
  | { kind: 'question'; question: Question; productIds: string[]; missing: string }
  | { kind: 'yes' } | { kind: 'no' } | { kind: 'undo' } | { kind: 'unclear' };

const NUMBERS: [string, number][] = [
  ['zero', 0], ['one', 1], ['two', 2], ['three', 3], ['four', 4], ['five', 5], ['six', 6], ['seven', 7], ['eight', 8], ['nine', 9], ['ten', 10], ['eleven', 11], ['twelve', 12], ['thirteen', 13], ['fourteen', 14], ['fifteen', 15], ['sixteen', 16], ['seventeen', 17], ['eighteen', 18], ['nineteen', 19], ['twenty', 20], ['thirty', 30], ['forty', 40], ['fifty', 50], ['sixty', 60], ['seventy', 70], ['eighty', 80], ['ninety', 90], ['half', .5], ['quarter', .25],
  ['ఒక', 1], ['ఒకటి', 1], ['రెండు', 2], ['మూడు', 3], ['నాలుగు', 4], ['నాలుగ', 4], ['ఐదు', 5], ['అయిదు', 5], ['ఆరు', 6], ['ఏడు', 7], ['ఎనిమిది', 8], ['తొమ్మిది', 9], ['పది', 10], ['పదకొండు', 11], ['పన్నెండు', 12], ['పదమూడు', 13], ['పద్నాలుగు', 14], ['పదిహేను', 15], ['పదహారు', 16], ['పదిహేడు', 17], ['పద్దెనిమిది', 18], ['ఇరవై', 20], ['ముప్పై', 30], ['నలభై', 40], ['యాభై', 50], ['అరవై', 60], ['డెబ్బై', 70], ['ఎనభై', 80], ['తొంభై', 90], ['అర', .5], ['పావు', .25],
  ['oka', 1], ['okati', 1], ['rendu', 2], ['moodu', 3], ['mudu', 3], ['nalugu', 4], ['aidu', 5], ['ayidu', 5], ['aaru', 6], ['yedu', 7], ['enimidi', 8], ['tommidi', 9], ['padi', 10], ['padihenu', 15], ['iravai', 20], ['muppai', 30], ['nalabhai', 40], ['yabhai', 50], ['ara', .5],
  ['एक', 1], ['दो', 2], ['तीन', 3], ['चार', 4], ['पांच', 5], ['पाँच', 5], ['छह', 6], ['छः', 6], ['छे', 6], ['सात', 7], ['आठ', 8], ['नौ', 9], ['दस', 10], ['ग्यारह', 11], ['बारह', 12], ['तेरह', 13], ['चौदह', 14], ['पंद्रह', 15], ['पन्द्रह', 15], ['सोलह', 16], ['सत्रह', 17], ['अठारह', 18], ['उन्नीस', 19], ['बीस', 20], ['पच्चीस', 25], ['तीस', 30], ['पैंतीस', 35], ['चालीस', 40], ['पैंतालीस', 45], ['पचास', 50], ['साठ', 60], ['सत्तर', 70], ['पचहत्तर', 75], ['अस्सी', 80], ['नब्बे', 90], ['आधा', .5], ['आधी', .5], ['पाव', .25], ['डेढ़', 1.5], ['ढाई', 2.5],
  ['ek', 1], ['do', 2], ['teen', 3], ['char', 4], ['chaar', 4], ['paanch', 5], ['panch', 5], ['chhe', 6], ['saat', 7], ['aath', 8], ['nau', 9], ['das', 10], ['barah', 12], ['pandrah', 15], ['bees', 20], ['pachees', 25], ['tees', 30], ['chalis', 40], ['pachas', 50], ['aadha', .5], ['dedh', 1.5], ['dhai', 2.5],
];
const TIMES: [RegExp, number][] = [[/^(hundred|vanda|vandala|sau|వంద|వందల|सौ)$/, 100], [/^(thousand|veyyi|vela|hazaar|hazar|వెయ్యి|వేల|వేలు|हज़ार|हजार)$/, 1000], [/^(lakhs?|లక్ష|लाख)$/, 100000]];
const plain = (text: string) => text.toLowerCase().normalize('NFC').replace(/[\u200b-\u200d]/g, '').replace(/ज़/g, 'ज़').replace(/ढ़/g, 'ढ़').replace(/ड़/g, 'ड़');
const WORTH = new Map(NUMBERS.map(([word, value]) => [plain(word), value]));
/** Words that are numbers in one language and everyday words in another count only before a unit. */
const ONLY_BEFORE_UNIT = new Set(['do', 'das', 'char', 'ara', 'one', 'oka', 'ek', 'एक', 'ఒక']);

const starts = (words: string) => new RegExp(`^(${words})`);
const OUT = starts('sold|sell|sale|gone|used|remove|minus|gave|given|damaged|expired|returned|took|ammanu|ammesa|ammin|ammes|ammam|poyay|theese|tiyyi|ichch|అమ్మ|పోయ|పాడ|తీసే|తీసి|తియ్|ఇచ్చ|వాడ|తగ్గి|bech|bik|nikal|nikaal|diya|diye|बेच|बिक|निकाल|निकल|दिया|दिये|दिए|दी$|खराब|घटा');
const IN = starts('add|came|come|receiv|bought|purchas|got|arriv|plus|deliver|new$|vacch|vach|konna|konn|tech|kalip|kalup|వచ్చ|కొన్న|తెచ్చ|యాడ్|కలుప|కలప|కలిప|వేసా|వేయ|aaya|aaye|aayi|kharid|khareed|jod|आया|आये|आए|आई|आयी|आ$|खरीद|ख़रीद|जोड|डाल|मिला|मिले|मंगाया|मंगवाया');
const SET = starts('left|have|has$|remain|balanc|total|count|there|stock|unnay|undi|migil|ఉన్న|ఉంది|మిగిల|మిగుల|స్టాక్|bacha|bache|hai$|hain$|बच|है|हैं|स्टॉक|कुल');
const ASK = starts('how|what|which|whats|entha|enni|yentha|yenni|evi|emi|kitn|kya|kaun|ఎంత|ఎన్ని|ఏమి|ఏవి|ఏం|ఏంటి|ఏది|ఏమేమి|ఉందా|ఉన్నాయా|ఉన్నాయ|कितन|क्या|कौन');
const LOW = starts('low|less|finish|running|empty|short|takkuva|ayipo|తక్కువ|అయిపో|కొరత|khatam|khatm|kam$|कम|खत्म|ख़त्म');
const ORDER = starts('order|need|reorder|buy|తెప్పి|ఆర్డర|కొనాలి|తేవాలి|కావాలి|teppinch|konali|mangwa|manga|ऑर्डर|मंगव|मँगव|मंगान|खरीदन|चाहिए');
const MONEY = starts('rupe|rs|inr|₹|rupay|రూపా|రూ$|रुप|रू$|रु$');
const AT = starts('price|rate|cost|at$|@|each|per$|ధర|రేటు|दाम|रेट|भाव|कीमत');
const SKIP = starts('the$|of$|a$|an$|in$|is$|are$|i$|we$|my$|me$|to$|for$|from$|only$|just$|today$|please$|now$|more$|some$|much$|many$|do$|does$|did$|it$|was$|were$|be$|been$|ne$|ka$|ki$|ke$|ko$|se$|hai|aur$|and$|mein$|main$|maine$|ga$|lo$|naa$|naaku$|ee$|idi$|roju$|eroju$|నా$|నేను$|ఈ$|రోజు|ఈరోజు|ఇప్పుడు|మన|మా$|లో$|కి$|కు$|ని$|ను$|గా$|ఇంకా|కొత్త|దగ్గర|చేయ|చెయ్|చేస|చేశ|చెప్ప|మొత్తం|का$|की$|के$|को$|में$|से$|ने$|मैं|मेरे|मेरी|आज|अभी|और$|नया|नए|नई|कर$|करो|किया|दो$|गया|गए|गये|गई|हुआ|हुए|था$|थे$|पर$|वाला|वाले|బాగా');
const JOIN = /^(and|also|then|మరియు|ఇంకా|अौर|और|तथा|aur|inka)$/;
const YES = /^(yes|yeah|ok|okay|save|correct|right|haan|ha|han|sare|sari|avunu|అవును|సరే|సేవ్|ఓకే|కరెక్ట్|हाँ|हां|हा|ठीक|सही|सेव|ओके)( (it|save|చేయి|చెయ్యి|చేయండి|సేవ్|है|करो|कर दो|सेव|hai|cheyyi))*$/;
const NO = /^(no|nope|cancel|wrong|stop|vaddu|nahi|nahin|వద్దు|కాదు|తప్పు|नहीं|नही|गलत|रद्द|मत)( .*)?$/;
const UNDO = /^(undo|take (it|that) back|వెనక్కి|వెనక్కు|వాపస్|वापस|undo that|undo it)( .*)?$/;

/** Names people say for what packets and shelves call something else. */
const SAME: string[][] = [
  ['rice', 'biyyam', 'chawal', 'బియ్యం', 'రైస్', 'चावल', 'राइस'], ['sugar', 'chakkera', 'panchadara', 'cheeni', 'చక్కెర', 'పంచదార', 'షుగర్', 'चीनी', 'शक्कर', 'शुगर'], ['salt', 'uppu', 'namak', 'ఉప్పు', 'नमक'],
  ['oil', 'nune', 'noone', 'tel', 'నూనె', 'ఆయిల్', 'तेल', 'ऑयल'], ['atta', 'flour', 'పిండి', 'గోధుమపిండి', 'आटा'], ['wheat', 'godhuma', 'గోధుమ', 'గోధుమలు', 'गेहूं', 'गेहूँ'],
  ['dal', 'pappu', 'daal', 'పప్పు', 'दाल'], ['toor', 'kandi', 'kandipappu', 'కందిపప్పు', 'కంది', 'तूर', 'अरहर'], ['chana', 'senaga', 'శనగ', 'శనగపప్పు', 'चना'], ['moong', 'pesara', 'పెసర', 'పెసరపప్పు', 'मूंग'], ['urad', 'minapa', 'మినప', 'మినపప్పు', 'उड़द'],
  ['milk', 'paalu', 'doodh', 'పాలు', 'మిల్క్', 'दूध'], ['curd', 'perugu', 'dahi', 'పెరుగు', 'दही'], ['tea', 'chai', 'టీ', 'చాయ్', 'चाय'], ['coffee', 'కాఫీ', 'कॉफी'], ['eggs', 'egg', 'guddu', 'gudlu', 'ande', 'గుడ్లు', 'గుడ్డు', 'अंडे', 'अंडा'],
  ['onion', 'onions', 'ullipaya', 'pyaz', 'ఉల్లిపాయలు', 'ఉల్లిపాయ', 'ఉల్లి', 'प्याज', 'प्याज़'], ['potato', 'potatoes', 'bangaladumpa', 'aloo', 'బంగాళదుంప', 'బంగాళాదుంపలు', 'ఆలూ', 'आलू'], ['tomato', 'tomatoes', 'టమాటా', 'టమాటాలు', 'టమాట', 'टमाटर'],
  ['soap', 'soaps', 'sabbu', 'sabun', 'సబ్బు', 'సబ్బులు', 'సోప్', 'साबुन'], ['biscuit', 'biscuits', 'బిస్కెట్', 'బిస్కెట్లు', 'బిస్కట్', 'बिस्किट', 'बिस्कुट'], ['chilli', 'chilly', 'mirchi', 'mirapa', 'మిర్చి', 'కారం', 'మిరప', 'मिर्च'], ['turmeric', 'pasupu', 'haldi', 'పసుపు', 'हल्दी'],
  ['cement', 'సిమెంట్', 'सीमेंट'], ['shampoo', 'షాంపూ', 'शैम्पू', 'शैंपू'], ['bread', 'బ్రెడ్', 'ब्रेड'], ['water', 'neellu', 'pani', 'నీళ్లు', 'వాటర్', 'पानी'], ['ghee', 'neyyi', 'నెయ్యి', 'घी'], ['jaggery', 'bellam', 'gud', 'బెల్లం', 'गुड़'], ['groundnut', 'palli', 'pallilu', 'peanut', 'peanuts', 'వేరుశనగ', 'పల్లీలు', 'मूंगफली'], ['coconut', 'kobbari', 'kobbarikaya', 'nariyal', 'కొబ్బరి', 'కొబ్బరికాయలు', 'नारियल'], ['hair', 'హెయిర్', 'हेयर'], ['pen', 'pens', 'పెన్ను', 'పెన్నులు', 'पेन'], ['notebook', 'notebooks', 'నోట్బుక్', 'नोटबुक', 'कॉपी'],
];
const CANON = new Map(SAME.flatMap((group) => group.map((word) => [plain(word), group[0]])));
const canon = (word: string) => CANON.get(word) || (/^[a-z]{4,}s$/.test(word) ? word.slice(0, -1) : word);

const wordsOf = (text: string) => plain(text)
  .replace(/(\d),(?=\d{2,3}\b)/g, '$1')
  .replace(/₹\s*(\d+(?:\.\d+)?)/g, ' $1 rupees ')
  .replace(/(\d)([^\d.\s])/g, '$1 $2')
  .replace(/[^\p{L}\p{M}\p{N}.\s@]/gu, ' ')
  .replace(/\.(?!\d)/g, ' ')
  .split(/\s+/).filter(Boolean);

function close(a: string, b: string) {
  if (a === b) return 1;
  const short = Math.min(a.length, b.length);
  if (short >= 3 && (a.startsWith(b) || b.startsWith(a))) return .8;
  if (short < 4 || Math.abs(a.length - b.length) > 2) return 0;
  // One or two wrong letters, as speech often gives.
  let row = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= b.length; j += 1) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + Number(a[i - 1] !== b[j - 1]));
    row = next;
  }
  return row[b.length] <= (short > 6 ? 2 : 1) ? .7 : 0;
}

/** The product someone means, or null when nothing in the shop is close enough. */
export function findProduct(said: string[] | string, items: Pick<StockItem, 'id' | 'name'>[]) {
  const words = (Array.isArray(said) ? said : wordsOf(said)).map(canon).filter((word) => !/^\d/.test(word));
  if (!words.length) return null;
  let best: { item: Pick<StockItem, 'id' | 'name'>; score: number } | null = null;
  for (const item of items) {
    const name = wordsOf(item.name).filter((word) => !/^\d/.test(word) && !readUnit(word)).map(canon);
    if (!name.length) continue;
    const hits = words.map((word) => Math.max(...name.map((part) => close(word, part))));
    const covered = hits.reduce((sum, hit) => sum + hit, 0) / words.length;
    if (covered < .5) continue;
    const score = covered + .2 * (hits.filter(Boolean).length / name.length);
    if (!best || score > best.score) best = { item, score };
  }
  return best?.item || null;
}

type Token = { word: string; number?: number; unit?: string };
/** Joins number words together: "two hundred and fifty" is one number. */
function read(words: string[]): Token[] {
  const tokens: Token[] = [];
  const worth = (index: number) => {
    const word = words[index];
    if (/^\d+(\.\d+)?$/.test(word)) return Number(word);
    const value = WORTH.get(word);
    if (value === undefined) return undefined;
    if (ONLY_BEFORE_UNIT.has(word)) {
      const next = words[index + 1] || '';
      return readUnit(next) || WORTH.has(next) || TIMES.some(([rule]) => rule.test(next)) || (word !== 'do' && word !== 'das' && word !== 'char' && word !== 'ara' && MONEY.test(next)) ? value : undefined;
    }
    return value;
  };
  for (let i = 0; i < words.length; i += 1) {
    let value = worth(i);
    const times = TIMES.find(([rule]) => rule.test(words[i]))?.[1];
    if (value === undefined && times === undefined) {
      // "Parle G" is a name; "500 g" is a weight.
      const unit = readUnit(words[i]) && (words[i].length > 2 || /^(kg|ml|dz)$/.test(words[i]) || tokens[tokens.length - 1]?.number !== undefined);
      tokens.push({ word: words[i], unit: unit ? words[i] : undefined });
      continue;
    }
    let total = 0;
    let part = value ?? 1;
    const said = [words[i]];
    if (value === undefined) { total = times!; part = 0; }
    let digits = /^\d/.test(words[i]);
    while (i + 1 < words.length) {
      const next = words[i + 1];
      const by = TIMES.find(([rule]) => rule.test(next))?.[1];
      if (by) { total += (part || 1) * by; part = 0; digits = false; i += 1; said.push(next); continue; }
      const skip = /^(and|a)$/.test(next) && /^(half|quarter)$/.test(words[i + (next === 'and' && words[i + 2] === 'a' ? 3 : 2)] || '') ? (words[i + 2] === 'a' ? 3 : 2) : next === 'and' && total > 0 && worth(i + 2) !== undefined ? 2 : 1;
      value = worth(i + skip);
      if (value === undefined || digits && value >= 1) break;
      const fits = value < 1 || (part === 0 && total > 0) || (part >= 20 && part % 10 === 0 && value < 10);
      if (!fits) break;
      part += value;
      i += skip;
      said.push(next);
    }
    tokens.push({ word: said.join(' '), number: total + part });
  }
  return tokens;
}

const moveOf = (words: string[]): Move | null => (words.some((word) => OUT.test(word)) ? 'out' : words.some((word) => IN.test(word)) ? 'in' : words.some((word) => SET.test(word)) ? 'set' : null);
const isProductWord = (word: string) => CANON.has(word);
const noise = (word: string) => !isProductWord(word) && [OUT, IN, SET, ASK, MONEY, AT, SKIP, JOIN].some((rule) => rule.test(word));

export function understand(text: string, items: Pick<StockItem, 'id' | 'name'>[]): Understood {
  const words = wordsOf(text);
  const whole = words.join(' ');
  if (!words.length) return { kind: 'unclear' };
  if (YES.test(whole)) return { kind: 'yes' };
  if (UNDO.test(whole)) return { kind: 'undo' };
  if (NO.test(whole)) return { kind: 'no' };

  const tokens = read(words);
  const counted = tokens.some((token) => token.number !== undefined);
  const asks = /[?？]/.test(text) || words.some((word) => ASK.test(word));
  const nameWords = (list: Token[]) => list.filter((token) => token.number === undefined && !token.unit && !noise(token.word) && !LOW.test(token.word) && !ORDER.test(token.word)).map((token) => token.word);

  if (!counted || (asks && !words.some((word) => IN.test(word) || OUT.test(word)))) {
    const name = nameWords(tokens);
    const found = name.length ? findProduct(name, items) : null;
    const question: Question | null = words.some((word) => ORDER.test(word)) ? 'order' : words.some((word) => LOW.test(word)) ? 'low' : asks && words.some((word) => OUT.test(word)) ? 'sold' : asks || found ? 'have' : null;
    if (!question) return { kind: 'unclear' };
    // "How much stock is there?" names nothing; "how much paneer?" names something the shop doesn't have.
    return { kind: 'question', question, productIds: found ? [found.id] : [], missing: !found && name.length && question !== 'low' && question !== 'order' ? name.join(' ') : '' };
  }

  // One sentence can hold several items: "rice 5 bags, sugar 10 kg and oil 20 litres came".
  const groups: Token[][] = [[]];
  let seen = false;
  const commas = plain(text).split(/[,;\n]+(?!\d{3}\b)/).map((piece) => read(wordsOf(piece))).filter((piece) => piece.length);
  if (commas.length > 1 && commas.every((piece) => piece.some((token) => token.number !== undefined))) groups.splice(0, 1, ...commas);
  else for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    const later = tokens.slice(i + 1);
    if (JOIN.test(token.word) && seen && later.some((next) => next.number !== undefined)) { groups.push([]); seen = false; continue; }
    if (token.number !== undefined && !MONEY.test(tokens[i + 1]?.word || '') && !AT.test(tokens[i - 1]?.word || '')) seen = true;
    groups[groups.length - 1].push(token);
  }

  const all = moveOf(words);
  const changes: SpokenChange[] = [];
  for (const group of groups.slice(0, 20)) {
    let quantity: number | null = null;
    let unit: string | null = null;
    let price: number | null = null;
    let size: number | undefined;
    group.forEach((token, index) => {
      if (token.number === undefined) { if (token.unit && !unit) unit = token.unit; return; }
      const next = group[index + 1];
      const before = group[index - 1];
      if (next && MONEY.test(next.word) || before && (AT.test(before.word) || MONEY.test(before.word))) { price ??= token.number; return; }
      const pack = (word?: string) => Boolean(word && !['kg', 'litre'].includes(readUnit(word)?.unit || 'kg'));
      const weight = (word?: string) => readUnit(word || '')?.factor === 1 && !pack(word);
      // "10 bags of 50 kg" and "50 kg bag, 10 bags" both mean 10 bags that hold 50 each.
      if (quantity !== null && next?.unit && pack(next.unit) && weight(unit || '')) { size = quantity; quantity = token.number; unit = next.unit; return; }
      if (quantity !== null && weight(next?.unit) && pack(unit || '')) { size = token.number; return; }
      if (quantity === null || (next?.unit && !unit)) { quantity = token.number; if (next?.unit) unit = next.unit; }
    });
    const name = nameWords(group);
    const found = findProduct(name, items);
    if (quantity === null || (!found && !name.length)) continue;
    const label = name.map(canon).join(' ');
    changes.push({ productId: found?.id || null, name: found?.name || label.charAt(0).toUpperCase() + label.slice(1), move: moveOf(group.map((token) => token.word)) || all || 'in', quantity, unit, price, ...(size ? { size } : {}) });
  }
  return changes.length ? { kind: 'changes', changes } : { kind: 'unclear' };
}
