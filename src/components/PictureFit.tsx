'use client';

import { useEffect, useRef, useState } from 'react';
import { CircleAlert, Loader2 } from 'lucide-react';
import { SHAPES, pictureProblem, placePicture, sizeText, type FitWay, type PictureProblem, type PictureShape } from '@/lib/pictureShapes';

export interface UnfitPicture { file: File; picture: ImageBitmap; problem: PictureProblem }

/** Null when the picture is fine as it is, or the browser can't open it (the upload then gives the reason). */
export async function checkPicture(file: File, shape: PictureShape): Promise<UnfitPicture | null> {
  if (file.type === 'application/pdf') return null;
  const picture = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => null);
  const problem = picture && pictureProblem(picture, shape);
  return picture && problem ? { file, picture, problem } : null;
}

/** Shown beside an upload box when a picture is the wrong size: says so, and makes it fit. */
export default function PictureFit({ item, shape, busy, onFitted, onCancel }: { item: UnfitPicture; shape: PictureShape; busy: boolean; onFitted: (file: File) => void; onCancel: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [way, setWay] = useState<FitWay>('fill');
  const [move, setMove] = useState(50);
  const frame = SHAPES[shape];
  const { picture, problem, file } = item;

  useEffect(() => {
    const context = canvas.current?.getContext('2d');
    if (!context) return;
    const place = placePicture(picture, frame, way, move / 100);
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, frame.width, frame.height);
    context.imageSmoothingQuality = 'high';
    context.drawImage(picture, place.x, place.y, place.width, place.height);
  }, [picture, frame, way, move]);

  const full = placePicture(picture, frame, 'fill');
  const trimmed = full.width - frame.width > 1 ? 'sideways' : full.height - frame.height > 1 ? 'up or down' : '';
  const use = () => canvas.current?.toBlob((blob) => blob && onFitted(new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' })), 'image/jpeg', 0.9);

  return (
    <div className="rounded-xl border border-[#F0C4BF] bg-white p-4 text-[15px]">
      <p role="alert" className="flex gap-2 font-semibold text-[#B42318]"><CircleAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" /> {problem.text}</p>
      <p className="mt-2 text-[#546C68]">We can fit it for you. This is how it will look:</p>
      <canvas ref={canvas} width={frame.width} height={frame.height} role="img" aria-label="Your picture after fitting" className={`mt-3 h-auto w-full rounded-lg border border-[#DAE5E1] ${shape === 'square' ? 'max-w-[220px]' : 'max-w-[420px]'}`} />
      {trimmed && (
        <>
          <div role="group" aria-label="How to fit" className="mt-3 inline-flex rounded-lg border border-[#CFDDD8] p-0.5">
            {([['fill', 'Fill the frame'], ['whole', 'Show whole picture']] as const).map(([id, name]) => (
              <button key={id} type="button" aria-pressed={way === id} onClick={() => setWay(id)} className={`min-h-10 rounded-md px-3 text-sm font-semibold ${way === id ? 'bg-[#E3F1EC] text-[#095A54]' : 'text-[#546C68]'}`}>{name}</button>
            ))}
          </div>
          {way === 'fill' && (
            <label className="mt-3 block max-w-[420px] text-sm font-semibold">Move picture {trimmed}
              <input type="range" min={0} max={100} value={move} onChange={(event) => setMove(Number(event.target.value))} className="mt-1 block h-8 w-full accent-[#0B7268]" />
            </label>
          )}
        </>
      )}
      {problem.small && <p className="mt-2 text-sm text-[#546C68]">This picture is small, so it may look a little blurred. A larger photo is better.</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" disabled={busy} onClick={use} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0B7268] px-5 font-semibold text-white hover:bg-[#095A54] disabled:opacity-60">{busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />} Fit to {sizeText(frame)}</button>
        <button type="button" disabled={busy} onClick={onCancel} className="min-h-11 rounded-xl px-4 font-semibold text-[#546C68] hover:text-[#0C2422]">Choose another</button>
      </div>
    </div>
  );
}
