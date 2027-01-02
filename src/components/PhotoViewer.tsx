'use client';

import { useEffect, useRef, useState } from 'react';
import { photoAddress, photoText } from '@/lib/photoText';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

/** A grid of photos. Pressing one opens it full size, with the rest a swipe or a key away. */
export default function PhotoGrid({ photos, name, whole = false }: { photos: string[]; name: string; /** Shows tall pages, such as a menu, without cutting them. */ whole?: boolean }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <>
      <ul className="grid grid-cols-2 gap-x-2 gap-y-5 sm:grid-cols-3 sm:gap-x-3 lg:grid-cols-4">
        {photos.map((url, index) => (
          <li key={photoAddress(url)}>
            <button type="button" aria-label={`Open ${name} photo ${index + 1} of ${photos.length}${photoText(url) && `: ${photoText(url)}`}`} onClick={() => setOpen(index)} className={`block w-full overflow-hidden rounded-[10px] bg-[#F5F8F6] ${whole ? 'aspect-[3/4] border border-[#DAE5E1]' : 'aspect-square'}`}>
              <img src={url} alt="" loading="lazy" decoding="async" className={`h-full w-full transition-opacity hover:opacity-90 ${whole ? 'object-contain' : 'object-cover'}`} />
            </button>
            {photoText(url) && <p className="mt-2 break-words text-[15px] leading-snug text-[#0C2422]">{photoText(url)}</p>}
          </li>
        ))}
      </ul>
      {open !== null && <PhotoViewer photos={photos} name={name} first={open} onClose={() => setOpen(null)} />}
    </>
  );
}

/** Pictures over the whole screen. */
export function PhotoViewer({ photos, name, first = 0, onClose }: { photos: string[]; name: string; first?: number; onClose: () => void }) {
  const [open, setOpen] = useState(first);
  const dialog = useRef<HTMLDialogElement>(null);
  const swipe = useRef<number | null>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);
  const go = (step: number) => setOpen((now) => (now + step + photos.length) % photos.length);
  const round = 'grid h-12 w-12 place-items-center rounded-full bg-white/15 text-white hover:bg-white/30';
  return (
    <dialog
      ref={dialog} aria-label={`${name} photos`} onClose={onClose}
      onKeyDown={(event) => { if (event.key === 'ArrowRight') go(1); if (event.key === 'ArrowLeft') go(-1); }}
      onPointerDown={(event) => { swipe.current = event.clientX; }}
      onPointerUp={(event) => { const moved = event.clientX - (swipe.current ?? event.clientX); swipe.current = null; if (photos.length > 1 && Math.abs(moved) > 50) go(moved < 0 ? 1 : -1); }}
      className="m-0 h-dvh max-h-none w-screen max-w-none touch-pan-y bg-[#041F1E] p-0 text-white"
    >
      <div className="grid h-full grid-rows-[auto_minmax(0,1fr)_auto]">
        <div className="flex items-center justify-between p-3 pl-5">
          <p role="status" className="font-semibold tabular-nums">{photos.length > 1 && `${open + 1} of ${photos.length}`}</p>
          <button type="button" aria-label="Close" onClick={() => dialog.current?.close()} className={round}><X aria-hidden="true" /></button>
        </div>
        <img src={photos[open]} alt={photoText(photos[open]) || `${name}, photo ${open + 1}`} draggable={false} className="h-full w-full select-none object-contain" />
        <div className="p-3">
          {photoText(photos[open]) && <p className="mx-auto max-w-[60ch] break-words px-3 pb-3 text-center">{photoText(photos[open])}</p>}
          <div className="flex justify-center gap-4">
          {photos.length > 1 && (
            <>
              <button type="button" aria-label="Previous photo" onClick={() => go(-1)} className={round}><ChevronLeft aria-hidden="true" /></button>
              <button type="button" aria-label="Next photo" onClick={() => go(1)} className={round}><ChevronRight aria-hidden="true" /></button>
            </>
          )}
          </div>
        </div>
      </div>
    </dialog>
  );
}
