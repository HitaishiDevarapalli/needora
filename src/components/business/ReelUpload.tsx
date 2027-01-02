'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Clapperboard, ImageIcon, Loader2, Pencil } from 'lucide-react';
import MediaEditor, { type Edited } from '@/components/editor/MediaEditor';
import { shapeHint } from '@/lib/pictureShapes';
import { dropFile, sendFile, type SentFile } from '@/lib/sendFile';
import { savePost, saveVideo } from '@/lib/storage';

const field = 'mt-1.5 block w-full rounded-xl border border-[#CFDDD8] bg-white px-4 py-3 font-normal outline-none focus:border-[#0B7268] focus:ring-2 focus:ring-[#0B7268]/20';
interface Picked { /** As it was chosen, so it can be edited again from the start. */ first: File; file: File; url: string; seconds: number }

/** Publishes a reel or an update without leaving the business dashboard. */
export default function ReelUpload({ onDone, onCancel }: { onDone: (message: string) => void; onCancel: () => void }) {
  const [kind, setKind] = useState<'reel' | 'update'>('reel');
  const [video, setVideo] = useState<Picked | null>(null);
  const [photo, setPhoto] = useState<Picked | null>(null);
  const [editing, setEditing] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  useEffect(() => () => { if (video) URL.revokeObjectURL(video.url); }, [video]);
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url); }, [photo]);

  const choose = (film: boolean, file?: File) => {
    if (!file) return;
    setProblem('');
    if (!file.type.startsWith(film ? 'video/' : 'image/')) return setProblem(film ? 'Choose a video.' : 'Choose a JPG, PNG or WebP picture.');
    setEditing(file);
  };
  const edited = ({ file, seconds = 0 }: Edited) => {
    (kind === 'reel' ? setVideo : setPhoto)({ first: editing!, file, url: URL.createObjectURL(file), seconds });
    setEditing(null);
  };

  const publish = async (event: FormEvent) => {
    event.preventDefault();
    if (kind === 'reel' && !video) return setProblem('Choose a video first.');
    setBusy(true);
    setProblem('');
    let uploaded: SentFile | undefined;
    try {
      if (kind === 'reel') {
        uploaded = await sendFile(video!.file);
        await saveVideo({ title: title.trim(), caption: text.trim(), videoUrl: uploaded.url, merchantId: '', merchantName: '', category: '', videoDurationSeconds: video!.seconds });
        onDone('Your reel is published.');
      } else {
        if (photo) uploaded = await sendFile(photo.file);
        await savePost({ businessId: '', businessName: '', authorName: '', content: text.trim(), imageUrl: uploaded?.url });
        onDone('Your update is published.');
      }
    } catch (error) {
      // Nothing was published, so the file isn't left behind.
      if (uploaded) await dropFile(uploaded);
      setProblem(error instanceof Error ? error.message : 'We couldn’t publish this. Please try again.');
      setBusy(false);
    }
  };

  const picker = 'flex min-h-32 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-[#9FBDB5] bg-[#F5F8F6] p-5 text-center hover:border-[#0B7268] has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-[#0B7268]/20';

  const again = 'inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#CFDDD8] px-4 font-semibold text-[#0B7268] hover:border-[#0B7268]';

  return (
    <form onSubmit={publish} className="max-w-2xl space-y-5">
      {editing && <MediaEditor file={editing} shape={kind === 'reel' ? 'tall' : 'photo'} onDone={edited} onCancel={() => setEditing(null)} />}
      <div role="group" aria-label="What to publish" className="inline-flex rounded-xl border border-[#CFDDD8] p-1">
        {([['reel', 'Video reel'], ['update', 'Shop update']] as const).map(([id, name]) => (
          <button key={id} type="button" aria-pressed={kind === id} disabled={busy} onClick={() => { setKind(id); setProblem(''); }} className={`min-h-10 rounded-lg px-4 font-semibold ${kind === id ? 'bg-[#E3F1EC] text-[#095A54]' : 'text-[#546C68]'}`}>{name}</button>
        ))}
      </div>

      {kind === 'reel' ? (
        <>
          <label className={picker}>
            <Clapperboard className="h-7 w-7 text-[#0B7268]" strokeWidth={1.7} aria-hidden="true" />
            <span className="font-semibold">{video ? 'Choose another video' : 'Choose a video'}</span>
            <span className="text-sm text-[#546C68]">Any length: you can cut it to 3 to 30 seconds, crop it and add effects</span>
            <input type="file" accept="video/*" className="sr-only" disabled={busy} onChange={(event) => { choose(true, event.target.files?.[0]); event.target.value = ''; }} />
          </label>
          {video && (
            <div className="flex flex-wrap items-end gap-4">
              <video src={video.url} controls playsInline className="aspect-[9/16] w-40 rounded-xl bg-[#062B2A] object-cover" />
              <button type="button" disabled={busy} onClick={() => setEditing(video.first)} className={again}><Pencil className="h-[18px] w-[18px]" aria-hidden="true" /> Edit again</button>
            </div>
          )}
          <label className="block font-semibold">Title<input required minLength={2} maxLength={120} value={title} onChange={(event) => setTitle(event.target.value)} className={field} /></label>
        </>
      ) : (
        <>
          <label className={picker}>
            <ImageIcon className="h-7 w-7 text-[#0B7268]" strokeWidth={1.7} aria-hidden="true" />
            <span className="font-semibold">{photo ? 'Choose another picture' : 'Add a picture (optional)'}</span>
            <span className="text-sm text-[#546C68]">{shapeHint('photo')}</span>
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy} onChange={(event) => { choose(false, event.target.files?.[0]); event.target.value = ''; }} />
          </label>
          {photo && (
            <div className="flex flex-wrap items-end gap-4">
              <img src={photo.url} alt="Your picture" className="aspect-[16/10] w-full max-w-sm rounded-xl object-cover" />
              <button type="button" disabled={busy} onClick={() => setEditing(photo.first)} className={again}><Pencil className="h-[18px] w-[18px]" aria-hidden="true" /> Edit again</button>
            </div>
          )}
        </>
      )}
      <label className="block font-semibold">{kind === 'reel' ? 'Caption (optional)' : 'What’s new?'}
        <textarea required={kind === 'update'} minLength={kind === 'update' ? 2 : undefined} maxLength={300} rows={3} value={text} onChange={(event) => setText(event.target.value)} className={field} />
      </label>
      {problem && <p role="alert" className="rounded-xl bg-[#FEF3F2] p-4 text-[#B42318]">{problem}</p>}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={busy} className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#0B7268] px-6 font-semibold text-white hover:bg-[#095A54] disabled:opacity-60">{busy && <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />} {busy ? 'Publishing…' : 'Publish'}</button>
        <button type="button" disabled={busy} onClick={onCancel} className="min-h-12 rounded-xl px-4 font-semibold text-[#546C68] hover:text-[#0C2422]">Cancel</button>
      </div>
    </form>
  );
}
