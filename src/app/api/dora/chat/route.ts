import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServiceClient } from '@/lib/supabase/server';

// Simple in-memory sliding window limiter: max 20 requests/min per IP/user (TR Section 5.7)
const rateBucket = new Map<string, number[]>();

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const windowStart = now - 60_000;
  const timestamps = (rateBucket.get(key) || []).filter((ts) => ts > windowStart);
  if (timestamps.length >= 20) {
    rateBucket.set(key, timestamps);
    return true;
  }
  timestamps.push(now);
  rateBucket.set(key, timestamps);
  return false;
}

interface DoraCardResult {
  id: string;
  type: 'shop' | 'product' | 'service';
  title: string;
  subtitle: string;
  city: string;
  state: 'Telangana' | 'Andhra Pradesh';
  priceLabel: string;
  whatsappPhone: string;
  href: string;
}

const TS_AP_LOCAL_CATALOG: DoraCardResult[] = [
  {
    id: 'shop-vijay-digitals',
    type: 'shop',
    title: 'Vijay Digitals - Benz Circle',
    subtitle: 'Authorized Electronics & Split AC Store · Verified GST',
    city: 'Vijayawada',
    state: 'Andhra Pradesh',
    priceLabel: '₹0 Platform Fee · In-store UPI / Cash',
    whatsappPhone: '919848011223',
    href: '/store/vijay-digitals',
  },
  {
    id: 'prod-daikin-ac',
    type: 'product',
    title: 'Daikin 1.5 Ton 5-Star Inverter Split AC',
    subtitle: 'Vijay Digitals · 40-70% lower enquiry friction',
    city: 'Vijayawada',
    state: 'Andhra Pradesh',
    priceLabel: '₹39,490 (MRP ₹48,000)',
    whatsappPhone: '919848011223',
    href: '/products',
  },
  {
    id: 'srv-ac-gas',
    type: 'service',
    title: 'Split AC Gas Refill & Cooling Diagnosis',
    subtitle: 'Sai CoolTech Services · 1.4 km away · Verified',
    city: 'Hyderabad',
    state: 'Telangana',
    priceLabel: 'Starts ₹499 (Inspection Fee)',
    whatsappPhone: '919849055441',
    href: '/services',
  },
  {
    id: 'srv-plumber-hanamkonda',
    type: 'service',
    title: 'Emergency Pipe Leak & Bathroom Plumber',
    subtitle: 'Kakatiya Home Repairs · Hanamkonda',
    city: 'Warangal',
    state: 'Telangana',
    priceLabel: 'Starts ₹199 (Inspection Fee)',
    whatsappPhone: '919701233445',
    href: '/services',
  },
  {
    id: 'shop-venkata-pharmacy',
    type: 'shop',
    title: 'Sri Venkata Medical & Pharmacy',
    subtitle: '24/7 Local Pharmacy & Health Essentials',
    city: 'Guntur',
    state: 'Andhra Pradesh',
    priceLabel: '₹0 Platform Fee · Reserve for Pickup',
    whatsappPhone: '919866122334',
    href: '/stores',
  },
  {
    id: 'srv-electrician-vizag',
    type: 'service',
    title: 'Licensed MCB & Inverter Electrician',
    subtitle: 'Coastal Volt Services · MVP Colony',
    city: 'Visakhapatnam',
    state: 'Andhra Pradesh',
    priceLabel: 'Starts ₹149 (Inspection Fee)',
    whatsappPhone: '919949877665',
    href: '/services',
  },
];

function keywordFallback(query: string, city?: string) {
  const q = query.toLowerCase();
  const terms = q.split(/\s+/).filter((w) => w.length >= 2);
  let matches = TS_AP_LOCAL_CATALOG.filter((item) => {
    const hay = `${item.title} ${item.subtitle} ${item.city} ${item.type}`.toLowerCase();
    return terms.some((t) => hay.includes(t));
  });
  if (matches.length === 0) {
    matches = TS_AP_LOCAL_CATALOG.slice(0, 3);
  }
  const intent = {
    mode: q.includes('repair') || q.includes('plumber') || q.includes('electrician') || q.includes('ac') || q.includes('service')
      ? 'services'
      : 'products',
    category: q.includes('ac') ? 'AC Repair' : q.includes('pharmacy') ? 'Pharmacy' : 'Local Discovery',
    locality: city || 'Telangana & Andhra Pradesh',
    budget: null,
  };
  return { matches: matches.slice(0, 4), intent };
}

export async function POST(req: NextRequest) {
  const clientIp = req.headers.get('x-forwarded-for') || 'local-client';
  if (isRateLimited(clientIp)) {
    return NextResponse.json(
      { error: 'Rate limit exceeded (max 20 Dora requests/minute). Please wait briefly.' },
      { status: 429 }
    );
  }

  let body: { message?: string; language?: string; city?: string; customerId?: string } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const userMessage = (body.message || '').trim();
  const language = body.language === 'te' || body.language === 'hi' ? body.language : 'en';
  const city = (body.city || 'Vijayawada').trim();

  if (!userMessage) {
    return NextResponse.json({ error: 'Prompt message cannot be empty.' }, { status: 400 });
  }

  const groqKey = process.env.GROQ_API_KEY;
  const startedAt = Date.now();
  let wrapperStatus: 'success' | 'fallback' | 'failed' = 'fallback';
  let errorMessage: string | null = null;
  let groqLatencyMs = 0;

  const fallbackResult = keywordFallback(userMessage, city);
  let replyText =
    language === 'te'
      ? `${city} సమీపంలోని ధృవీకరించబడిన Needora దుకాణాలు మరియు సర్వీస్ భాగస్వాములు ఇవి. నేరుగా వాట్సాప్ ద్వారా విచారించండి (0% కమీషన్).`
      : language === 'hi'
        ? `${city} के पास सत्यापित Needora दुकानें और सर्विस पार्टनर यहाँ हैं। बिना किसी प्लेटफ़ॉर्म शुल्क के सीधे WhatsApp से पूछताछ करें।`
        : `Here are verified Telangana & Andhra Pradesh local matches near ${city} with ₹0 platform fee:`;

  let intentPayload = fallbackResult.intent;

  if (groqKey && !groqKey.includes('your_groq_api_key')) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${groqKey}`,
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          temperature: 0.2,
          response_format: { type: 'json_object' },
          messages: [
            {
              role: 'system',
              content:
                'You are Dora AI for Needora (Telangana & Andhra Pradesh ONLY, zero consumer commission, no online cart payments — only in-store pickup enquiry and ₹0 booking fee doorstep services). Respond with strict JSON: {"reply": string, "intent": {"mode": "products"|"services", "category": string, "budget": number|null, "locality": string}}. Respond cleanly in the requested language code (' +
                language +
                ').',
            },
            {
              role: 'user',
              content: `City context: ${city}. User request: ${userMessage}`,
            },
          ],
        }),
      });
      clearTimeout(timer);
      groqLatencyMs = Date.now() - startedAt;

      if (groqRes.ok) {
        const json = await groqRes.json();
        const rawContent = json?.choices?.[0]?.message?.content;
        if (rawContent) {
          const parsed = JSON.parse(rawContent);
          if (typeof parsed.reply === 'string' && parsed.reply.trim()) {
            replyText = parsed.reply.trim();
          }
          if (parsed.intent && typeof parsed.intent === 'object') {
            intentPayload = { ...intentPayload, ...parsed.intent };
          }
          wrapperStatus = 'success';
        }
      } else {
        errorMessage = `Groq HTTP ${groqRes.status}`;
      }
    } catch (err) {
      clearTimeout(timer);
      groqLatencyMs = Date.now() - startedAt;
      errorMessage = err instanceof Error ? err.message : 'Groq timeout/network fallback';
    }
  }

  // Log performance telemetry cleanly when Supabase service key is configured
  const supabase = getSupabaseServiceClient();
  if (supabase) {
    try {
      await supabase.from('dora_ai_wrapper_logs').insert({
        customer_id: body.customerId || null,
        query_type: 'text',
        groq_latency_ms: groqLatencyMs || null,
        wrapper_status: wrapperStatus,
        error_message: errorMessage,
      });
    } catch {
      // Telemetry insert failure should never break Dora response
    }
  }

  return NextResponse.json({
    reply: replyText,
    detectedLanguage: language,
    intent: intentPayload,
    recommendations: fallbackResult.matches,
    wrapperStatus,
    latencyMs: groqLatencyMs,
  });
}
