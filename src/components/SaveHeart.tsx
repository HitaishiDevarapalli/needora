'use client';

import { Heart } from 'lucide-react';
import { useSaved, type SavedKind } from '@/hooks/useSaved';

/** The heart in the corner of a listing photo. Its parent must be positioned. */
export default function SaveHeart({ kind, id, name }: { kind: SavedKind; id: string; name: string }) {
  const [saved, toggle] = useSaved(kind, id);
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={`Save ${name}`}
      title={saved ? 'Saved' : 'Save'}
      onClick={() => void toggle()}
      className="absolute right-2.5 top-2.5 z-[2] grid h-11 w-11 place-items-center rounded-full bg-white text-[#0B7268] shadow-[0_1px_6px_rgba(6,43,42,.18)] transition-transform hover:scale-105 active:scale-90"
    >
      <Heart size={21} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
    </button>
  );
}
