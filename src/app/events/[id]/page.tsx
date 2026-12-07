import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
import { z } from 'zod';
export const dynamic = 'force-dynamic';
export default async function EventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const result = await getSupabaseServiceClient()?.from('events').select('*').eq('id', id).eq('is_published', true).maybeSingle();
  if (result?.error) throw new Error('Unable to load event.');
  if (!result?.data) notFound();
  const event = result.data;
  return <div className="min-h-screen bg-slate-50"><Header /><main className="mx-auto max-w-4xl px-4 py-10"><Link href="/events" className="underline">All events</Link><article className="mt-5 rounded-2xl border bg-white p-8"><h1 className="text-3xl font-bold">{event.title}</h1><p className="my-4">{new Date(event.starts_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} · {event.venue}, {event.city}</p><p>{event.description}</p><Link href="/events" className="mt-5 inline-block underline">Register interest</Link></article></main><Footer /></div>;
}
