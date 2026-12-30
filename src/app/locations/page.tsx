'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Loader2, MapPin } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import PageHead from '@/components/ui/PageHead';
import GoogleMapsView, { type PickedLocation } from '@/components/maps/GoogleMapsView';
import { getStoredCity, setStoredCity } from '@/lib/preferences';
import { readPosition, rememberCoords, shareVisitorArea } from '@/lib/shareLocation';

type Search = 'looking' | 'found' | 'blocked' | 'failed';

/** Finds the visitor by itself. The search box and pin are for when it can't, or gets it wrong. */
export default function LocationsPage() {
  const [search, setSearch] = useState<Search>('looking');
  const [area, setArea] = useState('');
  const [spot, setSpot] = useState<{ latitude: number; longitude: number } | undefined>();

  useEffect(() => {
    let live = true;
    void (async () => {
      try {
        const { coords } = await readPosition({ timeout: 10000, maximumAge: 300000 });
        if (!live) return;
        setSpot({ latitude: coords.latitude, longitude: coords.longitude });
        const found = await shareVisitorArea();
        if (!live) return;
        setArea(found || '');
        setSearch('found');
      } catch (problem) {
        if (!live) return;
        setArea(getStoredCity());
        setSearch((problem as GeolocationPositionError)?.code === 1 ? 'blocked' : 'failed');
      }
    })();
    return () => { live = false; };
  }, []);

  const move = useCallback((place: PickedLocation) => {
    rememberCoords(place.latitude, place.longitude);
    setSearch('found');
    if (!place.locality) { setArea(''); return; }
    const region = place.city && place.city !== place.locality ? place.city : place.state;
    const label = [place.locality, region].filter(Boolean).join(', ');
    setArea(label);
    setStoredCity(label);
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#0C2422]">
      <Header />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        <PageHead
          title="Your location"
          text="We use it to show the shops and services nearest to you."
          action={<Link href="/shops" className="inline-flex min-h-11 items-center rounded-xl bg-[#0B7268] px-5 font-semibold text-white hover:bg-[#095A54]">See shops near me</Link>}
        />
        <p role="status" className="mb-4 flex min-h-7 items-center gap-2 text-[17px] font-semibold">
          {search === 'looking'
            ? <><Loader2 className="h-5 w-5 animate-spin text-[#0B7268]" aria-hidden="true" /> Finding your location…</>
            : <><MapPin className="h-5 w-5 shrink-0 text-[#0B7268]" aria-hidden="true" /> {area || 'Location found'}</>}
        </p>
        {(search === 'blocked' || search === 'failed') && (
          <p className="mb-4 rounded-xl bg-[#FFF6E0] px-4 py-3 text-[#5C3D00]">
            {search === 'blocked' ? 'Location is turned off for Needora in this browser. Turn it on, or search for your area below.' : 'We couldn’t find your location just now. Search for your area below.'}
          </p>
        )}
        <GoogleMapsView mode="picker" heightClass="h-[380px] sm:h-[460px]" selectedLocation={spot} onLocationChange={move} />
      </main>
      <Footer />
    </div>
  );
}
