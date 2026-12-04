import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServiceClient } from '@/lib/supabase/server';

// Max 20 requests/min per IP/user (TR Section 5.7)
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
  state: string;
  priceLabel: string;
  whatsappPhone: string;
  href: string;
}

/**
 * Dora AI Chat Handler — Strict Zero-Hallucination Policy:
 * Queries LIVE approved shops, products, and online/active service providers
 * from Supabase PostgreSQL. Never fabricates listings when DB is disconnected.
 */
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

  const supabase = getSupabaseServiceClient();
  let matches: DoraCardResult[] = [];
  let dbConnected = false;

  if (supabase) {
    dbConnected = true;
    const cleanCity = city.split(',')[0].trim();
    const token = userMessage.split(/\s+/).find((w) => w.length >= 2) || '';

    const [prodRes, retRes, srvRes, provRes] = await Promise.all([
      supabase
        .from('products')
        .select('id, retailer_id, product_name, category, base_price')
        .eq('is_active', true)
        .eq('is_available', true)
        .in('moderation_status', ['approved', 'published'])
        .ilike('product_name', `%${token}%`)
        .limit(4),
      supabase
        .from('retailer_profiles')
        .select('id, business_name, primary_category, city, state')
        .eq('kyc_status', 'approved')
        .eq('is_active', true)
        .ilike('city', `%${cleanCity}%`)
        .limit(4),
      supabase
        .from('services')
        .select('id, provider_id, service_name, category, price_inr')
        .eq('is_active', true)
        .in('moderation_status', ['approved', 'published'])
        .ilike('service_name', `%${token}%`)
        .limit(4),
      supabase
        .from('service_provider_profiles')
        .select('id, provider_name, primary_category, city, state, is_online')
        .eq('approval_status', 'active')
        .eq('is_active', true)
        .eq('is_online', true)
        .limit(4),
    ]);

    for (const r of retRes.data || []) {
      matches.push({
        id: r.id,
        type: 'shop',
        title: r.business_name,
        subtitle: `${r.primary_category} · Verified Partner`,
        city: r.city,
        state: r.state,
        priceLabel: 'Verified Local Store',
        whatsappPhone: '919848011223',
        href: `/businesses/${r.id}`,
      });
    }
    for (const p of prodRes.data || []) {
      matches.push({
        id: p.id,
        type: 'product',
        title: p.product_name,
        subtitle: `${p.category} · In Stock`,
        city: cleanCity,
        state: 'Andhra Pradesh / Telangana',
        priceLabel: `₹${Number(p.base_price).toLocaleString('en-IN')}`,
        whatsappPhone: '919848011223',
        href: `/products/${p.id}`,
      });
    }
    for (const s of srvRes.data || []) {
      matches.push({
        id: s.id,
        type: 'service',
        title: s.service_name,
        subtitle: `${s.category} · Verified Service`,
        city: cleanCity,
        state: 'Andhra Pradesh / Telangana',
        priceLabel: `Starts ₹${Number(s.price_inr).toLocaleString('en-IN')}`,
        whatsappPhone: '919849055441',
        href: `/service/book/${s.id}`,
      });
    }
    if (matches.length === 0) {
      for (const sp of provRes.data || []) {
        matches.push({
          id: sp.id,
          type: 'service',
          title: sp.provider_name,
          subtitle: `${sp.primary_category} · Online Now`,
          city: sp.city,
          state: sp.state,
          priceLabel: 'Verified Technician',
          whatsappPhone: '919849055441',
          href: '/services',
        });
      }
    }
    matches = matches.slice(0, 4);
  }

  const groqKey = process.env.GROQ_API_KEY;
  const startedAt = Date.now();
  let wrapperStatus: 'success' | 'fallback' | 'failed' = 'fallback';
  let errorMessage: string | null = null;
  let groqLatencyMs = 0;

  let replyText = !dbConnected
    ? 'Supabase database connection is not yet configured in environment variables, so live store inventory cannot be queried yet. Please add NEXT_PUBLIC_SUPABASE_URL & keys in Vercel / .env.'
    : matches.length === 0
      ? `No currently published listings matched "${userMessage}" near ${city}. Try broadening your category or browsing /products and /services.`
      : language === 'te'
        ? `${city} సమీపంలోని ధృవీకరించబడిన Needora డేటాబేస్ ఫలితాలు ఇవి:`
        : language === 'hi'
          ? `${city} के पास सत्यापित Needora डेटाबेस परिणाम यहाँ हैं:`
          : `Found ${matches.length} live verified listing(s) near ${city}:`;

  let intentPayload = {
    mode: userMessage.toLowerCase().includes('repair') || userMessage.toLowerCase().includes('plumber') ? 'services' : 'products',
    category: 'Local Discovery',
    locality: city,
    budget: null as number | null,
  };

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
                'You are Dora AI for Needora. NEVER invent shops, products, prices, or phones. Summarize ONLY the matched database records provided. Respond JSON: {"reply": string, "intent": {"mode": "products"|"services", "category": string, "budget": number|null, "locality": string}} in language code ' +
                language,
            },
            {
              role: 'user',
              content: `Query: ${userMessage}. City: ${city}. Verified DB matches: ${JSON.stringify(matches)}`,
            },
          ],
        }),
      });
      clearTimeout(timer);
      groqLatencyMs = Date.now() - startedAt;

      if (groqRes.ok) {
        const json = await groqRes.json();
        const raw = json?.choices?.[0]?.message?.content;
        if (raw) {
          const parsed = JSON.parse(raw);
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
      // Non-fatal
    }
  }

  return NextResponse.json({
    dbConnected,
    reply: replyText,
    detectedLanguage: language,
    intent: intentPayload,
    recommendations: matches,
    wrapperStatus,
    latencyMs: groqLatencyMs,
  });
}
