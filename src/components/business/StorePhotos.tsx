'use client';

import { useState } from 'react';
import { MAX_STORE_PHOTOS, readPhotos } from '@/lib/priceCard';
import PhotoSet from './PhotoSet';
import { useExtras } from './useExtras';

/** Photos of the shop, or of a service partner's work. Each change is saved at once. */
export default function StorePhotos({ kind, onSaved }: { kind: 'retailer' | 'provider'; onSaved: (message: string) => void }) {
  const { profile, error, save } = useExtras(kind);
  const [changed, setChanged] = useState<string[] | null>(null);
  const [problem, setProblem] = useState('');
  const photos = changed ?? readPhotos(profile?.photo_urls);
  const store = kind === 'retailer';
  return (
    <section>
      <h2 className="text-xl font-bold">{store ? 'Store photos' : 'Work photos'}</h2>
      <p className="mb-5 mt-1 text-[15px] text-[#546C68]">{store ? 'Show your shop: the front, the inside, the counter, the team.' : 'Show your work: finished jobs, your workshop, your team.'} Write a few words under each photo. Customers see the photo and the words under “Photos” on your page.</p>
      {(error || problem) && <p role="alert" className="mb-4 font-semibold text-[#B42318]">{error || problem}</p>}
      {profile ? (
        <PhotoSet
          photos={photos} most={MAX_STORE_PHOTOS} name={store ? 'Store photo' : 'Work photo'}
          describe={store ? 'About this photo, such as “Our counter”' : 'About this photo, such as “AC repair”'}
          onChange={async (next) => {
            const failed = await save({ photos: next });
            setProblem(failed || '');
            if (failed) return;
            setChanged(next);
            onSaved(next.length > photos.length ? 'Photos added to your page.' : 'Photos saved.');
          }}
        />
      ) : !error && <p role="status">Loading your photos…</p>}
    </section>
  );
}
