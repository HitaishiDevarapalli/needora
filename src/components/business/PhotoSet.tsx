'use client';

import { useRef, useState } from 'react';
import { ArrowLeft, ImagePlus, Loader2, Pencil, Trash2 } from 'lucide-react';
import MediaEditor from '@/components/editor/MediaEditor';
import { MAX_PHOTO_TEXT, photoAddress, photoText, withPhotoText } from '@/lib/photoText';
import { uploadMedia } from '@/lib/uploadMedia';

/** Many photos at once: choose several, change their order, or remove one. */
export default function PhotoSet({ photos, most, name, whole = false, disabled = false, describe = '', onChange }: {
  photos: string[]; most: number; name: string; whole?: boolean; disabled?: boolean;
  /** An example. When given, each photo has a box for a few words about it. */
  describe?: string;
  /** May take time to save; the buttons wait for it. */
  onChange: (photos: string[]) => void | Promise<void>;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState('');
  const [problems, setProblems] = useState<string[]>([]);
  const [editing, setEditing] = useState<{ at: number; file: File } | null>(null);
  // What is typed but not saved yet, by photo. Saves go one after another, so a slow one never undoes a later one.
  const texts = useRef(new Map<string, string>());
  const saves = useRef<Promise<unknown>>(Promise.resolve());
  const send = (next: string[]) => {
    const ready = next.map((photo) => { const typed = texts.current.get(photoAddress(photo)); return typed === undefined ? photo : withPhotoText(photo, typed); });
    const save = saves.current.then(() => onChange(ready));
    saves.current = save.catch(() => undefined);
    return save;
  };
  const locked = Boolean(busy) || disabled;

  const change = async (next: string[]) => {
    setBusy('Saving…');
    try { await send(next); } finally { setBusy(''); }
  };
  const add = async (files: File[]) => {
    const room = most - photos.length;
    const chosen = files.slice(0, room);
    const wrong = files.length > room ? [`Only ${most} photos fit. ${files.length - room} ${files.length - room === 1 ? 'was' : 'were'} left out.`] : [];
    const added: string[] = [];
    for (const [index, file] of chosen.entries()) {
      setBusy(`Uploading ${index + 1} of ${chosen.length}…`);
      try { added.push((await uploadMedia(file, 'image')).url); } catch (problem) { wrong.push(`${file.name}: ${problem instanceof Error ? problem.message : 'This photo didn’t upload.'}`); }
    }
    setProblems(wrong);
    if (added.length) await change([...photos, ...added]); else setBusy('');
  };

  const edit = async (at: number) => {
    setBusy('Opening…');
    setProblems([]);
    try {
      const response = await fetch(photos[at]);
      if (!response.ok) throw new Error();
      const blob = await response.blob();
      setEditing({ at, file: new File([blob], 'photo.jpg', { type: blob.type || 'image/jpeg' }) });
    } catch { setProblems(['This photo couldn’t be opened. Please try again.']); }
    setBusy('');
  };
  const replace = async (file: File) => {
    const { at } = editing!;
    setEditing(null);
    setBusy('Saving…');
    try {
      const { url } = await uploadMedia(file, 'image');
      await change(photos.map((old, index) => (index === at ? withPhotoText(url, texts.current.get(photoAddress(old)) ?? photoText(old)) : old)));
    } catch (problem) { setBusy(''); setProblems([problem instanceof Error ? problem.message : 'This photo wasn’t saved. Please try again.']); }
  };

  return (
    <div>
      {editing && <MediaEditor file={editing.file} shape="free" onDone={({ file }) => void replace(file)} onCancel={() => setEditing(null)} />}
      <input
        ref={input} type="file" multiple hidden aria-label={`Choose ${name}`} accept="image/jpeg,image/png,image/webp"
        onChange={(event) => { const files = [...(event.target.files || [])]; event.target.value = ''; if (files.length) void add(files); }}
      />
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 items-start">
        {photos.map((url, index) => (
          <li key={photoAddress(url)}>
            <div className={`relative overflow-hidden rounded-xl border border-[#DAE5E1] bg-[#F5F8F6] ${whole ? 'aspect-[3/4]' : 'aspect-square'}`}>
            <img src={url} alt={`${name} ${index + 1}`} loading="lazy" className={`h-full w-full ${whole ? 'object-contain' : 'object-cover'}`} />
            <button
              type="button" disabled={locked} aria-label={`Delete photo ${index + 1}`}
              onClick={() => { if (window.confirm('Delete this photo?')) void change(photos.filter((_, at) => at !== index)); }}
              className="absolute right-2 top-2 flex h-10 items-center gap-1.5 rounded-full bg-white px-3 text-sm font-semibold text-[#B42318] shadow hover:bg-[#FEF3F2] disabled:opacity-50"
            ><Trash2 className="h-[18px] w-[18px]" aria-hidden="true" /> Delete</button>
            <button type="button" disabled={locked} aria-label={`Edit photo ${index + 1}`} onClick={() => void edit(index)} className="absolute bottom-2 right-2 grid h-10 w-10 place-items-center rounded-full bg-white text-[#0C2422] shadow hover:text-[#0B7268] disabled:opacity-50"><Pencil className="h-[18px] w-[18px]" aria-hidden="true" /></button>
            {index > 0 && (
              <button
                type="button" disabled={locked} aria-label={`Move photo ${index + 1} earlier`}
                onClick={() => { const next = [...photos]; [next[index - 1], next[index]] = [next[index], next[index - 1]]; void change(next); }}
                className="absolute bottom-2 left-2 grid h-10 w-10 place-items-center rounded-full bg-white text-[#0C2422] shadow hover:text-[#0B7268] disabled:opacity-50"
              ><ArrowLeft className="h-5 w-5" aria-hidden="true" /></button>
            )}
            </div>
            {describe && (
              <input
                type="text" aria-label={`About photo ${index + 1}`} placeholder={describe} maxLength={MAX_PHOTO_TEXT} defaultValue={photoText(url)} enterKeyHint="done"
                onChange={(event) => texts.current.set(photoAddress(url), event.target.value)}
                onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }}
                onBlur={(event) => { if (withPhotoText(url, event.target.value) !== url) void send(photos); }}
                className="mt-2 min-h-11 w-full rounded-lg border border-[#CFDDD8] bg-white px-3 text-base outline-none focus:border-[#0B7268] focus:ring-2 focus:ring-[#0B7268]/20"
              />
            )}
          </li>
        ))}
        {photos.length < most && (
          <li>
            <button type="button" disabled={locked} aria-label={busy ? undefined : 'Add photos'} onClick={() => input.current?.click()} className={`flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#0B7268] bg-[#F5F8F6] p-3 text-center font-semibold text-[#0B7268] hover:bg-[#E3F1EC] disabled:opacity-70 ${whole ? 'aspect-[3/4]' : 'aspect-square'}`}>
              {busy ? <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" /> : <ImagePlus className="h-6 w-6" aria-hidden="true" />}
              <span role="status">{busy || 'Add photos'}</span>
            </button>
          </li>
        )}
      </ul>
      <p className="mt-3 text-sm text-[#546C68]">{photos.length} of {most} photos. You can choose several at once, then tap the pencil to crop or add effects, or Delete to take one away. JPG, PNG or WebP, up to 10 MB each. At least 800 pixels wide looks best.</p>
      {problems.map((problem) => <p key={problem} role="alert" className="mt-2 font-semibold text-[#B42318]">{problem}</p>)}
    </div>
  );
}
