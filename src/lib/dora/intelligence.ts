export type DoraTargetKind = 'all' | 'shops' | 'products' | 'services';

export interface DoraConstraints {
  rawQuery: string;
  preferredKind: DoraTargetKind;
  maxPriceInr: number | null;
  verifiedOnly: boolean;
  urgentOnly: boolean;
  subjectWords: string[];
  cityHint: string | null;
}

export interface DoraRankableCandidate {
  id: string;
  kind: 'shops' | 'products' | 'services';
  title: string;
  subtitle: string;
  category: string;
  city: string;
  address: string;
  verified: boolean;
  available: boolean;
  rating: number | null;
  reviewCount: number;
  priceInr: number | null;
  distanceKm: number | null;
  whatsappPhone: string;
  href: string;
  updatedAt?: string | null;
}

export interface DoraRankedRecommendation extends DoraRankableCandidate {
  score: number;
  matchReasons: string[];
  missingFields: string[];
}

const KNOWN_NEIGHBOURHOODS = [
  'nidamanuru',
  'vijayawada',
  'ramavarapadu',
  'benz circle',
  'patamata',
  'gunadala',
  'guntur',
  'poranki',
  'kanuru',
  'gannavaram',
];

const STOP_WORDS = new Set([
  'find',
  'search',
  'need',
  'want',
  'looking',
  'for',
  'near',
  'nearby',
  'around',
  'in',
  'at',
  'the',
  'a',
  'an',
  'and',
  'or',
  'under',
  'below',
  'less',
  'than',
  'rs',
  'inr',
  'with',
  'best',
  'top',
  'good',
  'show',
  'me',
  'verified',
  'trusted',
]);

/** Everyday Telugu and Hindi words mapped to the English terms the catalogue is indexed by. */
const LOCAL_WORDS: Array<[RegExp, string]> = [
  [/ఏసీ|ఎసి|एसी/g, ' ac '],
  [/రిపేర్|రిపేరు|మరమ్మతు|मरम्मत|रिपेयर|ठीक कर\S*/g, ' repair '],
  [/ఎలక్ట్రీషియన్|बिजली ?(?:वाला|मिस्त्री)|इलेक्ट्रीशियन/g, ' electrician '],
  [/ప్లంబర్|प्लंबर/g, ' plumber '],
  [/మెకానిక్|मैकेनिक/g, ' mechanic '],
  [/రెస్టారెంట్|హోటల్|रेस्टोरेंट|रेस्तरां|होटल/g, ' restaurant '],
  [/బిర్యానీ|बिरयानी/g, ' biryani '],
  [/మందుల (?:షాపు|దుకాణం)|ఫార్మసీ|दवा(?:ई)? की दुकान|फार्मेसी/g, ' pharmacy '],
  [/దుకాణం|షాపు|షాప్|दुकान/g, ' shop '],
  [/ఫోన్|మొబైల్|फोन|मोबाइल/g, ' phone '],
  [/ల్యాప్‌?టాప్|लैपटॉप/g, ' laptop '],
  [/సెలూన్|బ్యూటీ పార్లర్|सैलून|ब्यूटी पार्लर/g, ' salon '],
  [/నమ్మకమైన|భరోసా|भरोसेमंद|विश्वसनीय/g, ' trusted '],
  [/ఇప్పుడు|ఈరోజు|ఈ రోజు|अभी|आज/g, ' today '],
  [/దగ్గరలో|దగ్గర|పాస్‌లో|के पास|पास में|नज़दीक|नजदीक/g, ' near '],
  [/నిడమానూరు|निडमानूरु|निदमानूरु/g, ' nidamanuru '],
  [/విజయవాడ|विजयवाड़ा|विजयवाडा/g, ' vijayawada '],
  [/రామవరప్పాడు|रामवरप्पाडु|रामावरप्पाडु/g, ' ramavarapadu '],
  [/బెంజ్ సర్కిల్|बेंज सर्कल/g, ' benz circle '],
  [/గుంటూరు|गुंटूर/g, ' guntur '],
];

function normaliseLanguage(message: string) {
  // "₹500 లోపు" and "500 रुपये से कम" put the limit after the number; move it in front.
  let text = message.replace(
    /(?:₹|రూ\.?|रु\.?)?\s*(\d[\d,]*)\s*(?:రూపాయల|రూపాయలు|రూ\.?|रुपये|रुपए|रु\.?|rs\.?)?\s*(?:లోపు|కంటే తక్కువ|से कम|के अंदर|के अन्दर|तक)/gi,
    ' under $1 '
  );
  for (const [pattern, word] of LOCAL_WORDS) text = text.replace(pattern, word);
  return text.replace(/(\d),(?=\d)/g, '$1');
}

export function extractQueryConstraints(rawMessage: string): DoraConstraints {
  const lower = normaliseLanguage(rawMessage.trim().toLowerCase());

  const priceMatch = lower.match(/(?:under|below|less than|within|max|<=)\s*(?:rs\.?|inr|₹)?\s*(\d{2,6})/i);
  const maxPriceInr = priceMatch ? Number(priceMatch[1]) : null;

  const verifiedOnly = /\b(verified|trusted|certified|official|approved)\b/i.test(lower);
  const urgentOnly = /\b(urgent|now|today|immediate|emergency|online)\b/i.test(lower);

  let preferredKind: DoraTargetKind = 'all';
  if (/\b(plumber|electrician|ac|repair|technician|service|carpenter|cleaning|salon|mechanic)\b/i.test(lower)) {
    preferredKind = 'services';
  } else if (/\b(buy|product|price|item|stock|charger|bulb|cement|rice|laptop|phone)\b/i.test(lower)) {
    preferredKind = 'products';
  } else if (/\b(shop|store|mart|pharmacy|bakery|restaurant|clinic|showroom|boutique)\b/i.test(lower)) {
    preferredKind = 'shops';
  }

  let cityHint: string | null = null;
  for (const area of KNOWN_NEIGHBOURHOODS) {
    if (lower.includes(area)) {
      cityHint = area
        .split(' ')
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ');
      break;
    }
  }

  const subjectWords = lower
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w) && !/^\d+$/.test(w));

  return {
    rawQuery: rawMessage.trim(),
    preferredKind,
    maxPriceInr: maxPriceInr !== null && Number.isFinite(maxPriceInr) ? maxPriceInr : null,
    verifiedOnly,
    urgentOnly,
    subjectWords,
    cityHint,
  };
}

export function rankAndExplainCandidates({
  candidates,
  constraints,
  city,
  maxResults = 5,
}: {
  candidates: DoraRankableCandidate[];
  constraints: DoraConstraints;
  city?: string;
  maxResults?: number;
}): DoraRankedRecommendation[] {
  const effectiveCity = (constraints.cityHint || city || '').split(',')[0].trim().toLowerCase();

  const scored: DoraRankedRecommendation[] = [];

  for (const item of candidates) {
    if (constraints.verifiedOnly && !item.verified) continue;
    if (constraints.maxPriceInr !== null && item.priceInr !== null && item.priceInr > constraints.maxPriceInr) {
      continue;
    }

    const haystack = `${item.title} ${item.subtitle} ${item.category} ${item.city} ${item.address}`.toLowerCase();
    const reasons: string[] = [];
    const missingFields: string[] = [];
    let score = 0;

    if (constraints.preferredKind !== 'all' && item.kind === constraints.preferredKind) {
      score += 2.5;
    }

    let matchedWords = 0;
    for (const word of constraints.subjectWords) {
      if (item.title.toLowerCase().includes(word)) {
        score += 4;
        matchedWords += 1;
      } else if (haystack.includes(word)) {
        score += 2;
        matchedWords += 1;
      }
    }

    if (constraints.subjectWords.length > 0 && matchedWords === 0) {
      continue;
    }
    if (matchedWords > 0) {
      reasons.push(`Matches "${constraints.subjectWords.slice(0, 3).join(' ')}"`);
    }

    if (effectiveCity && haystack.includes(effectiveCity)) {
      score += 2.5;
      reasons.push(`Located in ${effectiveCity.charAt(0).toUpperCase() + effectiveCity.slice(1)}`);
    }

    if (item.verified) {
      score += 3;
      reasons.push('Verified Needora partner');
    } else {
      missingFields.push('Verification pending');
    }

    if (item.available) {
      score += 1.5;
      reasons.push(item.kind === 'services' ? 'Currently active' : 'Listed available');
    } else {
      score -= 2;
      missingFields.push('Availability unconfirmed');
    }

    if (item.rating !== null && item.reviewCount > 0) {
      score += item.rating * 0.65;
      reasons.push(`${item.rating.toFixed(1)}★ (${item.reviewCount} reviews)`);
    } else {
      missingFields.push('No verified reviews yet');
    }

    if (item.priceInr !== null && item.priceInr > 0) {
      if (constraints.maxPriceInr !== null && item.priceInr <= constraints.maxPriceInr) {
        score += 2;
        reasons.push(`₹${item.priceInr} (within ₹${constraints.maxPriceInr})`);
      }
    } else if (item.kind !== 'shops') {
      missingFields.push('Price rate card not published');
    }

    if (item.distanceKm !== null) {
      score += Math.max(0, 3 - item.distanceKm * 0.25);
      reasons.push(`${item.distanceKm.toFixed(1)} km away`);
    }

    scored.push({
      ...item,
      score: Math.round(score * 100) / 100,
      matchReasons: reasons,
      missingFields,
    });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, maxResults);
}

export function buildGroundedSummary({
  constraints,
  ranked,
  dbConnected,
}: {
  constraints: DoraConstraints;
  ranked: DoraRankedRecommendation[];
  dbConnected: boolean;
}): string {
  if (!dbConnected) {
    return 'Live business listings require an active database connection in this environment. Once Supabase credentials are configured, Dora will rank verified nearby stores, products, and specialists for "' +
      constraints.rawQuery +
      '" directly from live database records.';
  }

  if (ranked.length === 0) {
    const scope = constraints.cityHint ? ` in ${constraints.cityHint}` : '';
    const budget = constraints.maxPriceInr ? ` under ₹${constraints.maxPriceInr}` : '';
    return `No verified Needora listings currently match "${constraints.rawQuery}"${scope}${budget}. Try broadening your search keywords or removing budget/area constraints.`;
  }

  const top = ranked[0];
  const reasonText = top.matchReasons.slice(0, 3).join(' · ');
  const missingNotice =
    top.missingFields.length > 0 ? ` Note: ${top.missingFields.join(', ').toLowerCase()} for top result.` : '';

  return `Found ${ranked.length} matching ${ranked.length === 1 ? 'listing' : 'listings'}. Top recommendation: **${top.title}** (${reasonText}).${missingNotice}`;
}
