'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { CheckCircle2, Link2, Loader2, LocateFixed, Map as MapIcon, MapPin } from 'lucide-react';
import { readPosition } from '@/lib/shareLocation';
import { isWithinTelanganaAndhraPradesh } from '@/lib/trValidation';
import { BOX } from './RegisterKit';

const GoogleMapsView = dynamic(() => import('@/components/maps/GoogleMapsView'), { ssr: false });

export type PickedPlace = { latitude: number; longitude: number; address?: string; locality?: string; city?: string; pincode?: string };

/** Three ways to say where the business is: this device, the map, or a link from Google Maps. */
export default function MapCard({ latitude, longitude, city, onPick }: { latitude: number | null; longitude: number | null; city: string; onPick: (place: PickedPlace) => void }) {
  const [open, setOpen] = useState<'map' | 'link' | ''>('');
  const [busy, setBusy] = useState<'here' | 'link' | ''>('');
  const [link, setLink] = useState('');
  const [problem, setProblem] = useState('');
  const placed = latitude != null && longitude != null;

  const accept = async (lat: number, lng: number) => {
    if (!isWithinTelanganaAndhraPradesh(lat, lng)) {
      setProblem('That place is outside Andhra Pradesh. Needora serves Andhra Pradesh for now.');
      return;
    }
    const hit = await fetch(`/api/maps/geocode?lat=${lat}&lng=${lng}`, { cache: 'no-store' }).then((r) => r.json()).then((body) => body.results?.[0]).catch(() => null);
    onPick({
      latitude: lat, longitude: lng, address: hit?.formattedAddress, locality: hit?.locality, city: hit?.city,
      pincode: /^[1-9][0-9]{5}$/.test(hit?.postalCode || '') ? hit.postalCode : undefined,
    });
    setOpen('');
  };

  const here = async () => {
    setBusy('here');
    setProblem('');
    try {
      const { coords } = await readPosition({ enableHighAccuracy: true, timeout: 12000 });
      await accept(coords.latitude, coords.longitude);
    } catch (error) {
      setProblem((error as GeolocationPositionError)?.code === 1 ? 'Location is blocked for Needora in this browser. Find the place on the map instead.' : 'We couldn’t find your location. Try the map instead.');
    } finally {
      setBusy('');
    }
  };

  const readLink = async () => {
    if (!link.trim()) return;
    setBusy('link');
    setProblem('');
    try {
      const response = await fetch(`/api/maps/link?url=${encodeURIComponent(link.trim())}`, { cache: 'no-store' });
      const body = await response.json();
      if (!response.ok) setProblem(body.error || 'We couldn’t read that link.');
      else await accept(body.latitude, body.longitude);
    } catch {
      setProblem('We couldn’t reach Needora. Check your connection.');
    } finally {
      setBusy('');
    }
  };

  const button = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border px-3 text-[14px] font-semibold transition hover:border-[#0B7268] hover:text-[#0B7268]';
  return (
    <section className="space-y-4 rounded-2xl border border-[#CFDDD8] p-4 sm:p-5" aria-label="Business location on map">
      <div>
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-[15px] font-bold"><MapPin className="h-[18px] w-[18px] text-[#0B7268]" /> Business location on map</h2>
          <span className="rounded-full bg-[#F0F4F2] px-2.5 py-1 text-[12px] font-semibold text-[#546C68]">Optional</span>
        </div>
        <p className="mt-1.5 text-[13px] text-[#546C68]">Directions will lead to this spot. Your written address is enough if you skip this.</p>
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        <button type="button" onClick={() => void here()} disabled={Boolean(busy)} className={`${button} border-[#CFDDD8]`}>
          {busy === 'here' ? <Loader2 className="h-[17px] w-[17px] animate-spin" /> : <LocateFixed className="h-[17px] w-[17px]" />} Current location
        </button>
        <button type="button" aria-expanded={open === 'map'} onClick={() => { setProblem(''); setOpen(open === 'map' ? '' : 'map'); }} className={`${button} ${open === 'map' ? 'border-[#0B7268] text-[#0B7268]' : 'border-[#CFDDD8]'}`}>
          <MapIcon className="h-[17px] w-[17px]" /> Find on map
        </button>
        <button type="button" aria-expanded={open === 'link'} onClick={() => { setProblem(''); setOpen(open === 'link' ? '' : 'link'); }} className={`${button} ${open === 'link' ? 'border-[#0B7268] text-[#0B7268]' : 'border-[#CFDDD8]'}`}>
          <Link2 className="h-[17px] w-[17px]" /> Paste Maps link
        </button>
      </div>
      {open === 'link' && (
        <div className="flex gap-2">
          <input
            type="text" inputMode="url" aria-label="Google Maps link" placeholder="https://maps.app.goo.gl/…" value={link} onChange={(event) => setLink(event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); void readLink(); } }}
            className={`${BOX} h-12 border-[#CFDDD8] px-4 text-[16px] outline-none focus:border-[#0B7268] sm:text-[15px]`}
          />
          <button type="button" onClick={() => void readLink()} disabled={busy === 'link'} className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-xl bg-[#0B7268] px-5 text-[15px] font-bold text-white">
            {busy === 'link' && <Loader2 className="h-4 w-4 animate-spin" />} Use
          </button>
        </div>
      )}
      {open === 'map' && (
        <GoogleMapsView
          mode="picker" heightClass="h-64"
          selectedLocation={{ city, latitude, longitude }}
          onLocationChange={(place) => onPick({
            latitude: place.latitude, longitude: place.longitude, address: place.address, locality: place.locality,
            // Without a postcode the map could not name the place, and its city is only a guess.
            ...(/^[1-9][0-9]{5}$/.test(place.postalCode || '') ? { city: place.city, pincode: place.postalCode } : {}),
          })}
        />
      )}
      {problem && <p role="alert" className="text-[13px] font-semibold text-[#B91C1C]">{problem}</p>}
      {placed && !problem && <p role="status" className="flex items-center gap-2 text-[14px] font-semibold text-[#0B7553]"><CheckCircle2 className="h-[18px] w-[18px]" /> Location added</p>}
    </section>
  );
}
