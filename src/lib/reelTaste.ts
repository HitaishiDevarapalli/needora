/** Which reels to show first: what someone searches for, watches and likes brings more of the same.
 *  It is kept in this browser only and never sent anywhere. */

export interface TasteReel { id: string; title?: string; caption?: string; merchantName?: string; category?: string }

/** What a reel or a search is about. Spellings people really type, saloon and salon alike, mean the same thing. */
const TOPICS: [id: string, name: string, words: RegExp][] = [
  ['salon', 'salon and beauty', /\bsal+o+ns?\b|beaut|parlou?r|\bhair|barber|\bspa\b|make ?up|facial|mehe?ndi|bridal|\bnails?\b|skin ?care|cosmetic|సెలూన్|సలూన్|బ్యూటీ|सैलून|ब्यूटी|पार्लर/i],
  ['food', 'food', /\bfoods?\b|restaurant|biryani|biriyani|\bhotels?\b|tiffin|\bcaf[eé]|coffee|baker|\bcakes?\b|sweets?\b|\bmeals?\b|dosa|idli|pizza|burger|juice|cater|kitchen|బిర్యానీ|హోటల్|बिरयानी|खाना/i],
  ['grocery', 'groceries', /grocer|kirana|supermarket|vegetable|\bfruits?\b|\bmilk\b|provision|\brice\b|spices|కిరాణా|కూరగాయ|किराना|सब्ज/i],
  ['fashion', 'clothes and fashion', /cloth|fashion|boutique|sare+s?\b|sari\b|kurt[ai]|dress|garment|tailor|handloom|footwear|\bshoes?\b|textile|చీర|బట్టలు|साड़ी|कपड़/i],
  ['jewellery', 'jewellery', /jewel|\bgold (ring|chain|ornament)|bangle|necklace|నగలు|ज्वेलर|गहने/i],
  ['ac', 'AC service', /\bac\b|a\/c|air ?condition|cooling|\bhvac\b|refrigerat|\bfridge/i],
  ['electric', 'electrical work', /electrician|electrical|wiring|inverter repair|switch ?board|ఎలక్ట్రీషియన్|बिजली|इलेक्ट्रीशियन/i],
  ['plumbing', 'plumbing', /plumb|\btaps?\b|\bpipes?\b|water ?tank|leak|ప్లంబర్|प्लंबर|प्लम्बर/i],
  ['cleaning', 'cleaning', /clean|housekeep|maid|pest|laundry|dry ?wash/i],
  ['vehicle', 'cars and bikes', /\bcars?\b|\bbikes?\b|automobile|mechanic|garage|two ?wheeler|vehicle|\btyres?\b/i],
  ['electronics', 'phones and electronics', /electronic|mobile (shop|phone|repair)|\bphones?\b|laptop|computer|\btv\b|television|headphone|camera|gadget/i],
  ['home', 'home and furniture', /furniture|\bsofa|decor|interior|carpent|paint|curtain|\blamps?\b|wood ?work/i],
  ['health', 'health', /health|medic|pharma|clinic|hospital|doctor|dental|dentist|\blab\b/i],
  ['fitness', 'fitness', /\bgym\b|fitness|yoga|zumba|workout/i],
  ['learning', 'classes', /tuition|coaching|school|college|education|\bclass(es)?\b|training|academy/i],
  ['events', 'events and photos', /event|wedding|function hall|photograph|\bdj\b|flower|decoration/i],
  ['property', 'property', /real estate|property|\bplots?\b|apartment|\brent(al)?\b|builder/i],
];
const KEY = 'needora_reel_taste_v1';
const MOST = 40;

export const topicsIn = (text: string) => TOPICS.filter(([, , words]) => words.test(text)).map(([id]) => id);
const about = (reel: TasteReel) => [reel.category, reel.title, reel.caption, reel.merchantName].filter(Boolean).join(' ');
/** The business's own category says what a reel is about better than its words do. */
export function topicsOf(reel: TasteReel) {
  const known = topicsIn(reel.category || '');
  return known.length ? known : topicsIn(about(reel));
}

const wordsIn = (text: string) => text.toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
/** Reels for what was typed, best first. "saloon beauty" gives salon reels only. */
export function searchReels<T extends TasteReel>(reels: T[], query: string): T[] {
  const words = wordsIn(query).filter((word) => word.length > 1);
  if (!words.length) return reels;
  const wanted = topicsIn(query);
  return reels
    .map((reel, order) => {
      const text = wordsIn(about(reel));
      const hits = words.filter((word) => text.some((part) => part.startsWith(word))).length;
      const same = topicsOf(reel).some((topic) => wanted.includes(topic));
      return { reel, order, score: (same ? 10 : 0) + (wanted.length && !same && hits < words.length ? 0 : hits) };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .map(({ reel }) => reel);
}

type Taste = Record<string, number>;
export function readTaste(): Taste {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
    return saved && typeof saved === 'object' ? Object.fromEntries(TOPICS.flatMap(([id]) => (Number(saved[id]) > 0 ? [[id, Math.min(MOST, Number(saved[id]))]] : []))) : {};
  } catch { return {}; }
}
/** Newer interests count more, because every older one fades a little each time. */
export function noteTaste(topics: string[], weight: number) {
  if (!topics.length) return;
  const taste = readTaste();
  Object.keys(taste).forEach((id) => { taste[id] *= 0.95; if (taste[id] < 0.4) delete taste[id]; });
  topics.forEach((id) => { taste[id] = Math.min(MOST, (taste[id] || 0) + weight / topics.length); });
  try { localStorage.setItem(KEY, JSON.stringify(taste)); } catch { /* Reels simply stay newest first. */ }
}
export function clearTaste() { try { localStorage.removeItem(KEY); } catch { /* Nothing was kept. */ } }

/** The interests strong enough to act on, strongest first. One glance at a reel is not one. */
export const favourites = (taste: Taste) => Object.entries(taste).filter(([, score]) => score >= 2).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id]) => id);
export const topicName = (id: string) => TOPICS.find(([topic]) => topic === id)?.[1] || '';

/** Mostly what this person likes, with something else after every three, so there is always something new. */
export function rankReels<T extends TasteReel>(reels: T[], taste: Taste): T[] {
  const likes = favourites(taste);
  if (!likes.length) return reels;
  const score = (reel: T) => Math.max(0, ...topicsOf(reel).map((topic) => (likes.includes(topic) ? taste[topic] : 0)));
  const liked = reels.filter((reel) => score(reel) > 0).sort((a, b) => score(b) - score(a));
  const others = reels.filter((reel) => !(score(reel) > 0));
  const mixed: T[] = [];
  while (liked.length || others.length) mixed.push(...liked.splice(0, 3), ...others.splice(0, liked.length ? 1 : others.length));
  return mixed;
}
