'use client';

import { useState } from 'react';
import { ExternalLink, Loader2, Navigation } from 'lucide-react';

/** Google's map of the place, and the way there from where the customer is. */
export default function EventWay({ place }: { place: string }) {
  const [start, setStart] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const to = encodeURIComponent(place);
  const find = () => {
    setProblem('');
    if (!navigator.geolocation) return setProblem('This phone can’t share its location. Open Google Maps instead.');
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => { setStart(`${coords.latitude.toFixed(5)},${coords.longitude.toFixed(5)}`); setBusy(false); },
      (error) => { setBusy(false); setProblem(error.code === 1 ? 'Location is turned off for Needora. Allow it in your browser, or open Google Maps.' : 'We couldn’t find where you are. Try again, or open Google Maps.'); },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
    );
  };
  const button = 'inline-flex min-h-[46px] items-center gap-2 rounded-[10px] px-5 font-semibold';
  return (
    <section className="mt-9" aria-labelledby="way-title">
      <h2 id="way-title" className="text-xl font-bold">How to get there</h2>
      <p className="mt-1 text-[#546C68]">{start ? 'The route from where you are now, with the distance and time.' : place}</p>
      <iframe
        key={start} title={start ? `Route to ${place}` : `Map of ${place}`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen
        src={start ? `https://www.google.com/maps?saddr=${start}&daddr=${to}&output=embed` : `https://www.google.com/maps?q=${to}&z=15&output=embed`}
        className="mt-4 h-[320px] w-full rounded-[12px] border border-[#DAE5E1] bg-[#F5F8F6] sm:h-[380px]"
      />
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" disabled={busy} onClick={find} className={`${button} bg-[#0B7268] text-white hover:bg-[#095A54] disabled:opacity-70`}>{busy ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <Navigation className="h-5 w-5" aria-hidden="true" />} {busy ? 'Finding you…' : start ? 'Update the route' : 'Show route from here'}</button>
        <a href={`https://www.google.com/maps/dir/?api=1&destination=${to}&travelmode=driving`} target="_blank" rel="noopener noreferrer" className={`${button} border border-[#CFDDD8] hover:border-[#0B7268]`}><ExternalLink className="h-5 w-5 text-[#0B7268]" aria-hidden="true" /> Start in Google Maps</a>
      </div>
      {problem && <p role="alert" className="mt-3 font-semibold text-[#B42318]">{problem}</p>}
    </section>
  );
}
