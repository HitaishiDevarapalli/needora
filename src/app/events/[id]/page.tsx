import type { Metadata } from 'next';
import Link from 'next/link';
import { cache } from 'react';
import { notFound, permanentRedirect } from 'next/navigation';
import { Calendar, MapPin, Ticket } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import EventWay from '@/components/EventWay';
import EventRegister from '@/components/EventRegister';
import styles from '@/components/Storefront.module.css';
import { registrationClosed } from '@/lib/eventRegistration';
import { EVENT_PICTURE, eventPrice, eventWhen } from '@/lib/eventText';
import { identifierColumn } from '@/lib/supabase/publicCatalog';
import { getSupabaseServiceClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ id: string }> };

const loadEvent = cache(async (id: string) => {
  const column = identifierColumn(id);
  if (!column) return null;
  const find = async (value: string) => {
    const result = await getSupabaseServiceClient()?.from('events').select('*').eq(column, value).eq('is_published', true).maybeSingle();
    if (result?.error) throw new Error('Unable to load event.');
    return result?.data || null;
  };
  // Older event slugs ended in eight random letters.
  return (await find(id)) || (/-[0-9a-f]{8}$/.test(id) && column === 'slug' ? find(id.slice(0, -9)) : null);
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = await loadEvent((await params).id);
  return event ? { title: `${event.title} | Needora`, description: event.description } : { title: 'Event not found | Needora' };
}

export default async function EventPage({ params }: Props) {
  const { id } = await params;
  const event = await loadEvent(id);
  if (!event) notFound();
  if (event.slug && id !== event.slug) permanentRedirect('/events/' + event.slug);
  const place = [event.venue, event.city].filter(Boolean).join(', ');
  return (
    <div className="premium-site flex min-h-screen flex-col bg-white">
      <Header />
      <main className={styles.main}>
        <nav className={styles.crumbs} aria-label="Breadcrumb">
          <Link href="/">Home</Link><span aria-hidden="true">/</span>
          <Link href="/events">Events</Link><span aria-hidden="true">/</span>
          <span aria-current="page">{event.title}</span>
        </nav>
        <div className={styles.top} style={{ alignItems: 'start' }}>
          <div>
            <img src={event.banner_url || EVENT_PICTURE} alt="" className={`${styles.photo} mb-7`} />
            <h1>{event.title}</h1>
            <ul className={styles.facts}>
              <li><Calendar aria-hidden="true" />{eventWhen(event.starts_at, event.ends_at)}</li>
              <li><MapPin aria-hidden="true" /><a className="hover:underline" target="_blank" rel="noopener noreferrer" href={'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(place)}>{place}</a></li>
              <li><Ticket aria-hidden="true" />{Number(event.price_inr) > 0 ? `${eventPrice(event.price_inr)} for each person` : 'Free entry'}</li>
            </ul>
            <p className={`${styles.text} mt-6`}>{event.description}</p>
            {place && <EventWay place={place} />}
          </div>
          <EventRegister eventId={event.id} path={'/events/' + (event.slug || event.id)} title={event.title} price={Number(event.price_inr) || 0} closed={registrationClosed(event)} />
        </div>
      </main>
      <Footer />
    </div>
  );
}
