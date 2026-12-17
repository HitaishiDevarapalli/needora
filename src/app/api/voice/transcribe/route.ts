import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServiceClient } from '@/lib/supabase/server';

const MAX_AUDIO_BYTES = 5 * 1024 * 1024; // 5 MB (TR Section 11.2 dora-audio quota)

export async function POST(req: NextRequest) {
  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Expected multipart/form-data with audio file.' }, { status: 400 });
  }

  const audio = formData.get('audio');
  if (!(audio instanceof File)) {
    return NextResponse.json({ error: 'Audio file field "audio" is required.' }, { status: 400 });
  }

  if (audio.size > MAX_AUDIO_BYTES) {
    return NextResponse.json({ error: 'Voice recording exceeds 5 MB limit.' }, { status: 413 });
  }

  const groqKey = process.env.GROQ_API_KEY;
  if (!groqKey || groqKey.includes('your_groq_api_key')) {
    return NextResponse.json(
      {
        transcript: '',
        fallbackRequired: true,
        message: 'Server Groq Whisper key not configured; use browser Web Speech recognition.',
      },
      { status: 200 }
    );
  }

  const rawLang = String(formData.get('language') || '').trim().toLowerCase();
  const lang = ['en', 'te', 'hi'].includes(rawLang) ? rawLang : '';

  const startedAt = Date.now();
  const groqForm = new FormData();
  groqForm.append('file', audio, audio.name || 'voice.webm');
  groqForm.append('model', 'whisper-large-v3');
  if (lang) groqForm.append('language', lang);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      signal: controller.signal,
      headers: { Authorization: `Bearer ${groqKey}` },
      body: groqForm,
    });
    clearTimeout(timer);
    const latency = Date.now() - startedAt;

    if (!res.ok) {
      return NextResponse.json({ error: `Whisper HTTP ${res.status}` }, { status: 502 });
    }

    const data = await res.json();
    const supabase = getSupabaseServiceClient();
    if (supabase) {
      await supabase.from('dora_ai_wrapper_logs').insert({
        query_type: 'voice',
        whisper_latency_ms: latency,
        wrapper_status: 'success',
      });
    }

    return NextResponse.json({
      transcript: data.text || '',
      latencyMs: latency,
    });
  } catch (err) {
    clearTimeout(timer);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Whisper transcription timed out.' },
      { status: 504 }
    );
  }
}
