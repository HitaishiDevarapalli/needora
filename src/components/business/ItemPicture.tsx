'use client';

import { useState } from 'react';
import { Camera, Loader2 } from 'lucide-react';
import MediaEditor from '@/components/editor/MediaEditor';
import type { PictureShape } from '@/lib/pictureShapes';
import { uploadMedia } from '@/lib/uploadMedia';

/** A small square that takes one item's picture, from the camera or the phone's photos. */
export default function ItemPicture({ url, name, large, shape = 'square', person, onPicture, onProblem, onBusy }: {
  url?: string | null;
  name: string;
  large?: boolean;
  shape?: PictureShape;
  /** A round photo of someone, kept with the account pictures. */
  person?: boolean;
  onPicture: (url: string) => void | Promise<void>;
  onProblem: (message: string) => void;
  onBusy?: (busy: boolean) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<File | null>(null);
  const choose = async (file: File) => {
    setBusy(true);
    onBusy?.(true);
    onProblem('');
    try {
      await onPicture((await uploadMedia(file, person ? 'avatar' : 'image')).url);
    } catch (error) {
      onProblem(error instanceof Error && error.message ? error.message : 'We couldn’t upload that picture. Please try again.');
    } finally {
      setBusy(false);
      onBusy?.(false);
    }
  };
  return (
    <>
    <label className={`relative grid shrink-0 cursor-pointer place-items-center overflow-hidden border ${person ? 'rounded-full' : 'rounded-lg'} text-[#0B7268] hover:border-[#0B7268] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#0B7268]/40 ${url ? 'border-[#CFDDD8]' : 'border-dashed border-[#0B7268] bg-[#F5F8F6]'} ${large ? 'h-24 w-24' : 'h-14 w-14'}`}>
      {busy ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
        : url ? <img src={url} alt="" className="h-full w-full object-cover" />
          : <span className="grid justify-items-center text-xs font-semibold leading-tight"><Camera className="h-5 w-5" aria-hidden="true" />{large ? 'Add photo' : 'Photo'}</span>}
      <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy} aria-label={`${url ? 'Change' : 'Add'} photo of ${name || (person ? 'yourself' : 'this item')}`} onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ''; if (file) setEditing(file); }} />
    </label>
    {editing && <MediaEditor file={editing} shape={shape} round={person} onDone={({ file }) => { setEditing(null); void choose(file); }} onCancel={() => setEditing(null)} />}
    </>
  );
}
