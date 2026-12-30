import { categoryKey, subcategorySlug } from '@/lib/catalog/subcategories';
import { groupCategories } from '@/lib/catalog/categoryGroups';

export interface PageToOpen { href: string; name: string }

// "open", "show me", "take me to" in English, Telugu and Hindi. Telugu and Hindi put them last.
const ASK_FIRST = /^(?:(?:please|hey|hi|ok|dora|can you|could you)[\s,]+)*(?:open|go to|goto|take me to|navigate to|show(?: me)?)\s+/i;
const ASK_LAST = /\s*(?:open|ఓపెన్|తెరువు|తెరవండి|తెరవు|खोलो|खोलें|खोलिए|ओपन)(?:\s*(?:చేయి|చేయండి|చెయ్యి|చెయ్|karo|cheyyi|cheyandi|chey|cheyi|करो|करें|कर दो))?[\s.!]*$/i;

const PAGES: [RegExp, PageToOpen][] = [
  [/^(home|main page|హోమ్|होम)$/, { href: '/', name: 'the home page' }],
  [/^((all|local|nearby) )?(shops?|stores?|దుకాణాలు|షాపులు|दुकानें|दुकान)$/, { href: '/shops', name: 'shops' }],
  [/^(all )?(products?|items?|ఉత్పత్తులు|उत्पाद)$/, { href: '/products', name: 'products' }],
  [/^((all|local|home) )?(services?|సేవలు|सेवाएं|सेवाएँ)$/, { href: '/services', name: 'services' }],
  [/^(reels?|videos?|రీల్స్|रील्स)$/, { href: '/reels', name: 'reels' }],
  [/^(jobs?|find jobs?|ఉద్యోగాలు|नौकरी|नौकरियां)$/, { href: '/jobs', name: 'jobs' }],
  [/^(offers?|deals?|ఆఫర్లు|ऑफर)$/, { href: '/offers', name: 'offers' }],
  [/^(local )?(events?|ఈవెంట్స్|इवेंट)$/, { href: '/events', name: 'events' }],
  [/^(my )?(cart|basket|కార్ట్|कार्ट)$/, { href: '/cart', name: 'your cart' }],
  [/^(my )?(orders?|bookings?|orders and bookings|ఆర్డర్లు|ऑर्डर)$/, { href: '/orders', name: 'your orders' }],
  [/^(my )?(saved|saved items|saved favourites|favou?rites|wishlist)$/, { href: '/profile/saved', name: 'your saved items' }],
  [/^(my )?(account|profile|ప్రొఫైల్|प्रोफाइल)$/, { href: '/profile', name: 'your account' }],
  [/^(my )?enquir(y|ies)$/, { href: '/enquiries', name: 'your enquiries' }],
  [/^(the )?(needora )?app$/, { href: '/get-app', name: 'the app page' }],
  [/^((my )?business|shop|service|retailer) dashboard$/, { href: '/business', name: 'your business dashboard' }],
  [/^help$/, { href: '/help', name: 'help' }],
];

/** What people call each category, spelling slips included. */
const WORDS: [RegExp, string][] = [
  [/^(sal+o+ns?|saloons?|barbers?|hair ?cut|beauty( parlou?rs?)?|parlou?rs?|spa|సెలూన్|సలూన్|బ్యూటీ పార్లర్|सैलून|सलून|ब्यूटी पार्लर)$/, 'Beauty & Salon'],
  [/^(grocer(y|ies)|kirana|supermarkets?|కిరాణా|కిరాణ|किराना)$/, 'Grocery'], [/^(medicals?|medicines?|pharmac(y|ies)|chemists?|మెడికల్|मेडिकल)$/, 'Pharmacy'],
  [/^(electronics?|tvs?|ఎలక్ట్రానిక్స్|इलेक्ट्रॉनिक्स)$/, 'Electronics'], [/^(electricians?|ఎలక్ట్రీషియన్|इलेक्ट्रीशियन)$/, 'Electricians'], [/^(plumbers?|plumbing|ప్లంబర్|प्लंबर)$/, 'Plumbers'],
  [/^(ac|a c|ac repairs?|appliance repairs?|ఏసీ|ఏసీ రిపేర్|एसी रिपेयर)$/, 'AC & Appliance Repair'], [/^(cleaning|cleaners?|home cleaning|క్లీనింగ్|सफाई)$/, 'Cleaning'],
  [/^(restaurants?|hotels? food|food|tiffins?|రెస్టారెంట్|रेस्टोरेंट)$/, 'Restaurants'], [/^(clothes|clothing|fashion|dress(es)?|sarees?|బట్టలు|कपड़े)$/, 'Fashion'],
  [/^(footwear|shoes?|chappals?|చెప్పులు|जूते)$/, 'Footwear'], [/^(mobiles?|phones?|mobile phones?|మొబైల్స్|मोबाइल)$/, 'Mobile Phones'],
  [/^(furniture|home decor|ఫర్నిచర్|फर्नीचर)$/, 'Home Decor'], [/^(hospitals?|clinics?|doctors?|ఆసుపత్రి|अस्पताल)$/, 'Hospitals'],
  [/^(bike|car|car and bike|bike repair|car repair|mechanics?|automotive|మెకానిక్|मैकेनिक)$/, 'Automotive'], [/^(gyms?|fitness|జిమ్|जिम)$/, 'Gym'], [/^pets?( shops?)?$/, 'Pet Shops'], [/^(education|schools?|colleges?|tuitions?)$/, 'Education'], [/^(packers?( and| &)?( movers?)?|movers?)$/, 'Packers & Movers'], [/^(astrolog(y|ers?)|జ్యోతిష్యం|ज्योतिष)$/, 'Astrology'],
];

/** "Open salon category" → the page to open. Anything that isn't clearly a request to open something stays a normal question. */
export function pageToOpen(message: string): PageToOpen | null {
  const text = message.trim().replace(/[.!?।]+$/, '');
  if (text.length > 80 || !(ASK_FIRST.test(text) || ASK_LAST.test(text))) return null;
  const target = text
    .replace(ASK_FIRST, '').replace(ASK_LAST, '').toLowerCase()
    .replace(/^(the|a|all|any|me|my nearby|nearby|nearest|local)\s+/, '')
    .replace(/\s+(please|for me|near me|nearby|near by|around me|in my area)$/, '')
    .replace(/\s*(categor(y|ies)|page|section|tab|కేటగిరీ|పేజీ|कैटेगरी|पेज)$/, '').trim();
  if (!target) return null;
  const page = PAGES.find(([words]) => words.test(target));
  if (page) return page[1];

  // "salon services" or "grocery shops" picks one list; otherwise everything in the category is shown.
  const kind = target.match(/\s+(shops?|stores?|products?|items?|services?|business(?:es)?)$/)?.[1] || '';
  const word = kind ? target.slice(0, -kind.length).trim() : target;
  const named = WORDS.find(([words]) => words.test(word))?.[1] || WORDS.find(([words]) => words.test(target))?.[1];
  const known = named || [word, `${word}s`].find((name) => subcategorySlug(name) && categoryKey(name) !== subcategorySlug(name));
  if (!known) return null;
  const path = /^(shop|store)/.test(kind) ? '/shops' : /^(product|item)/.test(kind) ? '/products' : /^service/.test(kind) ? '/services' : '/search';
  const group = groupCategories([{ name: known, slug: subcategorySlug(known) }], [])[0];
  return { href: `${path}?category=${encodeURIComponent(group.key)}`, name: group.name };
}

export const openedText = (language: 'en' | 'te' | 'hi', name: string) =>
  language === 'te' ? `${name} తెరిచాను.` : language === 'hi' ? `${name} खोल दिया है।` : `Opening ${name}.`;
