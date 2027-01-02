import type { DoraLanguage } from '@/lib/dora-i18n';
import { amount, isLow, lowLevel, ONE_UNIT, tidy, UNIT_WORDS, type StockItem, type StockUnit } from './units';
import type { Move, Question } from './understand';

const en = {
  title: 'Stock', intro: 'Say what came in or went out. Needora does the counting.',
  speak: 'Tap and speak', listening: 'Listening. Tap when you finish', thinking: 'Working it out…', type: 'Or type it here', send: 'Send',
  try: 'You can say', examples: ['5 bags of rice came', 'Sold 2 kg sugar', 'How much rice is left?', 'What should I order?'],
  heard: 'You said', save: 'Save', saveAll: 'Save all', cancel: 'Cancel', sayYes: 'Say “yes” or tap Save.',
  in: 'Came in', out: 'Went out', set: 'I have now', quantity: 'Quantity', unit: 'Unit', product: 'Product', newProduct: 'New product', name: 'Name', price: 'Selling price (₹)',
  holds: (one: string, of: string) => `How many ${of} in one ${one}?`, newPrice: (price: string) => `Change the selling price to ₹${price}`,
  now: 'Now', after: 'After this', low: 'Running low', lowNone: 'Nothing is running low.', all: 'All products', search: 'Find a product', notCounted: 'Not counted yet', none: 'No products yet. Say “10 kg rice came” to add your first one.', noMatch: 'No product matches that.',
  change: 'Change', recent: 'Recent changes', noRecent: 'Nothing has changed yet.', undo: 'Undo', undone: 'Taken back', warn: 'Tell me when it falls to', counted: 'Counted in', pack: 'Packed in', packNone: 'Not packed', close: 'Close', sold: 'Sold today',
  other: 'Online order or product page', added: 'Came in', took: 'Went out', counting: 'Counted', back: 'Taken back', hear: 'Speak replies', failed: 'This wasn’t saved. Please try again.', noHear: 'I didn’t catch that. Say a product and how much, like “Rice 10 kg came”.', outOf: 'Finished', move: 'Add or take away',
};
const te: typeof en = {
  title: 'స్టాక్', intro: 'ఏం వచ్చిందో, ఏం అమ్ముడైందో చెప్పండి. లెక్క నీడోరా చూసుకుంటుంది.',
  speak: 'నొక్కి మాట్లాడండి', listening: 'వింటున్నాను. అయ్యాక నొక్కండి', thinking: 'చూస్తున్నాను…', type: 'లేదా ఇక్కడ టైప్ చేయండి', send: 'పంపండి',
  try: 'ఇలా చెప్పవచ్చు', examples: ['బియ్యం 5 బస్తాలు వచ్చాయి', 'చక్కెర 2 కిలోలు అమ్మాను', 'బియ్యం ఎంత ఉంది?', 'ఏమి ఆర్డర్ చేయాలి?'],
  heard: 'మీరు చెప్పింది', save: 'సేవ్', saveAll: 'అన్నీ సేవ్', cancel: 'వద్దు', sayYes: '“అవును” అనండి లేదా సేవ్ నొక్కండి.',
  in: 'వచ్చింది', out: 'పోయింది', set: 'ఇప్పుడు ఉన్నది', quantity: 'ఎంత', unit: 'కొలత', product: 'వస్తువు', newProduct: 'కొత్త వస్తువు', name: 'పేరు', price: 'అమ్మే ధర (₹)',
  holds: (one, of) => `ఒక ${one}లో ఎన్ని ${of}?`, newPrice: (price) => `అమ్మే ధర ₹${price} గా మార్చు`,
  now: 'ఇప్పుడు', after: 'దీని తర్వాత', low: 'తక్కువగా ఉన్నవి', lowNone: 'ఏదీ తక్కువగా లేదు.', all: 'అన్ని వస్తువులు', search: 'వస్తువును వెతకండి', notCounted: 'ఇంకా లెక్కించలేదు', none: 'వస్తువులు లేవు. “బియ్యం 10 కిలోలు వచ్చింది” అని చెప్పి మొదలుపెట్టండి.', noMatch: 'ఆ పేరుతో వస్తువు లేదు.',
  change: 'మార్చు', recent: 'ఇటీవలి మార్పులు', noRecent: 'ఇంకా మార్పులు లేవు.', undo: 'వెనక్కి', undone: 'వెనక్కి తీసుకున్నారు', warn: 'ఇంతకు తగ్గితే చెప్పు', counted: 'లెక్కించే కొలత', pack: 'ప్యాకింగ్', packNone: 'ప్యాకింగ్ లేదు', close: 'మూసివేయి', sold: 'ఈరోజు అమ్మినవి',
  other: 'ఆన్‌లైన్ ఆర్డర్ లేదా ప్రొడక్ట్ పేజీ', added: 'వచ్చింది', took: 'పోయింది', counting: 'లెక్కించారు', back: 'వెనక్కి తీసుకున్నారు', hear: 'సమాధానాలు వినిపించు', failed: 'సేవ్ కాలేదు. మళ్లీ ప్రయత్నించండి.', noHear: 'అర్థం కాలేదు. “బియ్యం 10 కిలోలు వచ్చింది” లాగా వస్తువు, ఎంత అని చెప్పండి.', outOf: 'అయిపోయింది', move: 'కలపండి లేదా తీయండి',
};
const hi: typeof en = {
  title: 'स्टॉक', intro: 'क्या आया और क्या बिका, बस बोलिए। हिसाब नीडोरा रखेगा।',
  speak: 'दबाकर बोलिए', listening: 'सुन रहा हूँ। पूरा होने पर दबाएँ', thinking: 'देख रहा हूँ…', type: 'या यहाँ लिखें', send: 'भेजें',
  try: 'ऐसे बोल सकते हैं', examples: ['चावल की 5 बोरी आई', '2 किलो चीनी बेची', 'चावल कितना है?', 'क्या मंगवाना है?'],
  heard: 'आपने कहा', save: 'सेव करें', saveAll: 'सब सेव करें', cancel: 'रहने दें', sayYes: '“हाँ” बोलिए या सेव दबाइए।',
  in: 'आया', out: 'गया', set: 'अभी है', quantity: 'कितना', unit: 'माप', product: 'सामान', newProduct: 'नया सामान', name: 'नाम', price: 'बेचने का दाम (₹)',
  holds: (one, of) => `एक ${one} में कितने ${of}?`, newPrice: (price) => `बेचने का दाम ₹${price} करें`,
  now: 'अभी', after: 'इसके बाद', low: 'कम हो रहा है', lowNone: 'कुछ भी कम नहीं है।', all: 'सारा सामान', search: 'सामान खोजें', notCounted: 'अभी गिना नहीं', none: 'अभी कोई सामान नहीं। “10 किलो चावल आया” बोलकर शुरू करें।', noMatch: 'इस नाम का सामान नहीं मिला।',
  change: 'बदलें', recent: 'हाल के बदलाव', noRecent: 'अभी कोई बदलाव नहीं।', undo: 'वापस लें', undone: 'वापस लिया', warn: 'इतना रह जाए तो बताना', counted: 'किसमें गिनें', pack: 'पैकिंग', packNone: 'पैकिंग नहीं', close: 'बंद करें', sold: 'आज बिका',
  other: 'ऑनलाइन ऑर्डर या प्रोडक्ट पेज', added: 'आया', took: 'गया', counting: 'गिना', back: 'वापस लिया', hear: 'जवाब बोलकर सुनाएँ', failed: 'सेव नहीं हुआ। फिर कोशिश करें।', noHear: 'समझ नहीं आया। सामान और मात्रा बोलिए, जैसे “10 किलो चावल आया”।', outOf: 'खत्म', move: 'जोड़ें या घटाएँ',
};
export const STOCK_WORDS: Record<DoraLanguage, typeof en> = { en, te, hi };
export type Sold = Record<string, { today: number; recent: number }>;

/** How much to buy so the shelf lasts another two weeks. Nothing is suggested until something has sold. */
export const toOrder = (item: StockItem, sold: Sold) => {
  const used = sold[item.id]?.recent || 0;
  return used ? Math.max(0, Math.ceil(used + lowLevel(item) - (item.quantity || 0))) : 0;
};
const list = (parts: string[], lang: DoraLanguage) => (parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')}${{ en: ' and ', te: ', ', hi: ' और ' }[lang]}${parts[parts.length - 1]}`);

/** The spoken and written answer to a question, from the shop's own counts. */
export function answer(question: Question, ids: string[], missing: string, items: StockItem[], sold: Sold, lang: DoraLanguage): string {
  const has = (item: StockItem) => (item.quantity === null
    ? { en: `${item.name} isn’t counted yet. Say how much you have.`, te: `${item.name} ఇంకా లెక్కించలేదు. ఎంత ఉందో చెప్పండి.`, hi: `${item.name} अभी गिना नहीं है। कितना है, बोलिए।` }[lang]
    : item.quantity === 0 ? { en: `${item.name} is finished.`, te: `${item.name} అయిపోయింది.`, hi: `${item.name} खत्म हो गया है।` }[lang]
      : { en: `${item.name}: ${amount(item.quantity, item.unit, lang)} left.`, te: `${item.name}: ${amount(item.quantity, item.unit, lang)} ఉంది.`, hi: `${item.name}: ${amount(item.quantity, item.unit, lang)} है।` }[lang]);
  const chosen = ids.flatMap((id) => items.find((item) => item.id === id) || []);
  if (missing && !chosen.length) return { en: `I can’t find “${missing}” in your shop.`, te: `“${missing}” మీ షాపులో కనిపించలేదు.`, hi: `“${missing}” आपकी दुकान में नहीं मिला।` }[lang];
  if (question === 'sold') {
    const rows = (chosen.length ? chosen : items).filter((item) => sold[item.id]?.today);
    if (!rows.length) return { en: 'No sales counted today.', te: 'ఈరోజు అమ్మకాలు ఏవీ లెక్కలో లేవు.', hi: 'आज कोई बिक्री नहीं लिखी गई।' }[lang];
    return `${STOCK_WORDS[lang].sold}: ${list(rows.slice(0, 8).map((item) => `${item.name} ${amount(sold[item.id].today, item.unit, lang)}`), lang)}.`;
  }
  if (question === 'have' && chosen.length) return chosen.slice(0, 5).map(has).join(' ');
  const low = (chosen.length ? chosen : items).filter(isLow).sort((a, b) => a.quantity! - b.quantity!);
  if (question === 'have') {
    const counted = items.filter((item) => item.quantity !== null).length;
    return { en: `You have ${counted} products counted. ${low.length} running low.`, te: `${counted} వస్తువులు లెక్కలో ఉన్నాయి. ${low.length} తక్కువగా ఉన్నాయి.`, hi: `${counted} सामान गिने हुए हैं। ${low.length} कम हैं।` }[lang];
  }
  if (!low.length) return chosen.length ? chosen.map(has).join(' ') : STOCK_WORDS[lang].lowNone;
  const named = low.slice(0, 8);
  if (question === 'order') {
    const parts = named.map((item) => { const more = toOrder(item, sold); return more ? `${item.name} ${amount(more, item.unit, lang)}` : item.name; });
    return { en: `Order ${list(parts, lang)}.`, te: `ఇవి తెప్పించండి: ${list(parts, lang)}.`, hi: `ये मंगवाइए: ${list(parts, lang)}।` }[lang];
  }
  const parts = named.map((item) => `${item.name} ${item.quantity ? amount(item.quantity, item.unit, lang) : STOCK_WORDS[lang].outOf.toLowerCase()}`);
  return { en: `Running low: ${list(parts, lang)}.`, te: `తక్కువగా ఉన్నవి: ${list(parts, lang)}.`, hi: `ये कम हैं: ${list(parts, lang)}।` }[lang];
}

export function askToSave(name: string, move: Move, quantity: number, unit: StockUnit, lang: DoraLanguage) {
  const much = amount(quantity, unit, lang);
  return {
    en: { in: `Add ${much} of ${name}?`, out: `Take away ${much} of ${name}?`, set: `${name}: ${much} now?` },
    te: { in: `${name} ${much} కలపాలా?`, out: `${name} ${much} తీసేయాలా?`, set: `${name} ఇప్పుడు ${much}, సరేనా?` },
    hi: { in: `${name} ${much} जोड़ूँ?`, out: `${name} ${much} घटाऊँ?`, set: `${name} अभी ${much}, ठीक है?` },
  }[lang][move];
}
export function saved(rows: { name: string; quantity: number | null; unit: StockUnit | null; low: number | null }[], lang: DoraLanguage) {
  return rows.map((row) => {
    if (row.quantity === null) return { en: `${row.name}: taken back.`, te: `${row.name}: వెనక్కి తీసుకున్నాను.`, hi: `${row.name}: वापस ले लिया।` }[lang];
    const much = amount(tidy(row.quantity), row.unit, lang);
    const note = isLow(row) ? { en: ' Running low.', te: ' తక్కువగా ఉంది.', hi: ' कम हो रहा है।' }[lang] : '';
    return { en: `Saved. ${row.name}: ${much} now.`, te: `సేవ్ అయింది. ${row.name} ఇప్పుడు ${much}.`, hi: `सेव हो गया। ${row.name} अब ${much}।` }[lang] + note;
  }).join(' ');
}
export const needsSize = (name: string, one: StockUnit, of: StockUnit, lang: DoraLanguage) => `${name}: ${STOCK_WORDS[lang].holds(ONE_UNIT[lang][one], UNIT_WORDS[lang][of])}`;
const PROBLEM: Record<string, Record<DoraLanguage, string>> = {
  NOT_ENOUGH: { en: 'That is more than you have.', te: 'మీ దగ్గర అంత లేదు.', hi: 'आपके पास इतना नहीं है।' },
  NOT_COUNTED: { en: 'It isn’t counted yet. Say how much you have first.', te: 'ఇంకా లెక్కించలేదు. ముందు ఎంత ఉందో చెప్పండి.', hi: 'अभी गिना नहीं है। पहले कितना है, बोलिए।' },
  NEEDS_PRICE: { en: 'Add a selling price for the new product.', te: 'కొత్త వస్తువుకు అమ్మే ధర ఇవ్వండి.', hi: 'नए सामान का बेचने का दाम डालिए।' },
  CANNOT_UNDO: { en: 'There is nothing to take back.', te: 'వెనక్కి తీసుకోవడానికి ఏమీ లేదు.', hi: 'वापस लेने को कुछ नहीं है।' },
};
export const problem = (code: string | undefined, fallback: string, lang: DoraLanguage) => (code && PROBLEM[code]?.[lang]) || (lang === 'en' && fallback) || STOCK_WORDS[lang].failed;
