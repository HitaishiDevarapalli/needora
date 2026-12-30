'use client';

import { useState } from 'react';
import { Camera, Loader2 } from 'lucide-react';
import { SHAPES, pictureProblem, placePicture, type PictureShape } from '@/lib/pictureShapes';
import { uploadMedia } from '@/lib/uploadMedia';

/** Any phone photo becomes the shape an item is shown in, keeping its middle, or a person's face near the top. */
async function toFrame(file: File, shape: PictureShape, person?: boolean): Promise<File> {
  const picture = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => null);
  if (!picture) throw new Error('This picture can’t be opened. Try a JPG or PNG photo.');
  const frame = SHAPES[shape];
  if (!pictureProblem(picture, shape) && picture.width <= 1600) return file;
  const canvas = document.createElement('canvas');
  canvas.width = frame.width;
  canvas.height = frame.height;
  const context = canvas.getContext('2d')!;
  const place = placePicture(picture, frame, 'fill', person && picture.height > picture.width ? 0.2 : 0.5);
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, frame.width, frame.height);
  context.imageSmoothingQuality = 'high';
  context.drawImage(picture, place.x, place.y, place.width, place.height);
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.88));
  if (!blob) throw new Error('This picture can’t be opened. Try a JPG or PNG photo.');
  return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
}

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
  const choose = async (file: File) => {
    setBusy(true);
    onBusy?.(true);
    onProblem('');
    try {
      await onPicture((await uploadMedia(await toFrame(file, shape, person), person ? 'avatar' : 'image')).url);
    } catch (error) {
      onProblem(error instanceof Error && error.message ? error.message : 'We couldn’t upload that picture. Please try again.');
    } finally {
      setBusy(false);
      onBusy?.(false);
    }
  };
  return (
    <label className={`relative grid shrink-0 cursor-pointer place-items-center overflow-hidden border ${person ? 'rounded-full' : 'rounded-lg'} text-[#0B7268] hover:border-[#0B7268] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#0B7268]/40 ${url ? 'border-[#CFDDD8]' : 'border-dashed border-[#0B7268] bg-[#F5F8F6]'} ${large ? 'h-24 w-24' : 'h-14 w-14'}`}>
      {busy ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
        : url ? <img src={url} alt="" className="h-full w-full object-cover" />
          : <span className="grid justify-items-center text-xs font-semibold leading-tight"><Camera className="h-5 w-5" aria-hidden="true" />{large ? 'Add photo' : 'Photo'}</span>}
      <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy} aria-label={`${url ? 'Change' : 'Add'} photo of ${name || (person ? 'yourself' : 'this item')}`} onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ''; if (file) void choose(file); }} />
    </label>
  );
}
