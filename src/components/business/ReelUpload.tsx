'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Clapperboard, ImageIcon, Loader2 } from 'lucide-react';
import PictureFit, { checkPicture, type UnfitPicture } from '@/components/PictureFit';
import { shapeHint } from '@/lib/pictureShapes';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser';
import { savePost, saveVideo } from '@/lib/storage';

const field = 'mt-1.5 block w-full rounded-xl border border-[#CFDDD8] bg-white px-4 py-3 font-normal outline-none focus:border-[#0B7268] focus:ring-2 focus:ring-[#0B7268]/20';
interface Video { file: File; url: string; seconds: number; width: number; height: number }

async function send(file: File) {
  const response = await fetch('/api/media/sign', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mimeType: file.type, size: file.size }) });
  const permit = await response.json();
  if (!response.ok) throw new Error(permit.error || 'We couldn’t start the upload.');
  const client = getSupabaseBrowserClient();
  if (!client) throw new Error('File storage is unavailable right now. Please try again.');
  const sent = await client.storage.from(permit.bucket).uploadToSignedUrl(permit.storageKey, permit.token, file, { contentType: file.type, cacheControl: '31536000' });
  if (sent.error) throw new Error('The upload didn’t finish. Check your connection and try again.');
  return { bucket: permit.bucket, storageKey: permit.storageKey, url: permit.url as string };
}

/** Publishes a reel or an update without leaving the business dashboard. */
export default function ReelUpload({ onDone, onCancel }: { onDone: (message: string) => void; onCancel: () => void }) {
  const [kind, setKind] = useState<'reel' | 'update'>('reel');
  const [video, setVideo] = useState<Video | null>(null);
  const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null);
  const [unfit, setUnfit] = useState<UnfitPicture | null>(null);
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  useEffect(() => () => { if (video) URL.revokeObjectURL(video.url); }, [video]);
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url); }, [photo]);

  const chooseVideo = (file?: File) => {
    if (!file) return;
    setProblem('');
    setVideo(null);
    if (!['video/mp4', 'video/webm'].includes(file.type)) return setProblem('Choose an MP4 or WebM video.');
    if (file.size > 100 * 1024 * 1024) return setProblem('This video is too large. Keep it under 100 MB.');
    const url = URL.createObjectURL(file);
    const probe = document.createElement('video');
    probe.preload = 'metadata';
    probe.onloadedmetadata = () => {
      const seconds = Math.ceil(probe.duration);
      if (seconds < 3 || seconds > 30) {
        URL.revokeObjectURL(url);
        setProblem(`This video is ${seconds} seconds long. Reels are 3 to 30 seconds.`);
      } else setVideo({ file, url, seconds, width: probe.videoWidth, height: probe.videoHeight });
    };
    probe.onerror = () => { URL.revokeObjectURL(url); setProblem('This video can’t be opened. Try another one.'); };
    probe.src = url;
  };
  const keepPicture = (file: File) => { setUnfit(null); setPhoto({ file, url: URL.createObjectURL(file) }); };
  const choosePhoto = async (file?: File) => {
    if (!file) return;
    setProblem('');
    setUnfit(null);
    if (!file.type.startsWith('image/')) return setProblem('Choose a JPG, PNG or WebP picture.');
    const wrong = await checkPicture(file, 'photo');
    if (wrong) setUnfit(wrong);
    else keepPicture(file);
  };

  const publish = async (event: FormEvent) => {
    event.preventDefault();
    if (kind === 'reel' && !video) return setProblem('Choose a video first.');
    setBusy(true);
    setProblem('');
    let uploaded: Awaited<ReturnType<typeof send>> | undefined;
    try {
      if (kind === 'reel') {
        uploaded = await send(video!.file);
        await saveVideo({ title: title.trim(), caption: text.trim(), videoUrl: uploaded.url, merchantId: '', merchantName: '', category: '', videoDurationSeconds: video!.seconds });
        onDone('Your reel is published.');
      } else {
        if (photo) uploaded = await send(photo.file);
        await savePost({ businessId: '', businessName: '', authorName: '', content: text.trim(), imageUrl: uploaded?.url });
        onDone('Your update is published.');
      }
    } catch (error) {
      // Nothing was published, so the file isn't left behind.
      if (uploaded) await fetch('/api/media/upload', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(uploaded) }).catch(() => undefined);
      setProblem(error instanceof Error ? error.message : 'We couldn’t publish this. Please try again.');
      setBusy(false);
    }
  };

  const wrongShape = video && Math.abs(video.width / video.height / (9 / 16) - 1) > 0.05;
  const picker = 'flex min-h-32 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-[#9FBDB5] bg-[#F5F8F6] p-5 text-center hover:border-[#0B7268] has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-[#0B7268]/20';

  return (
    <form onSubmit={publish} className="max-w-2xl space-y-5">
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
            <span className="text-sm text-[#546C68]">Best size 1080 × 1920 pixels (upright) · 3 to 30 seconds · MP4 or WebM · up to 100 MB</span>
            <input type="file" accept="video/mp4,video/webm" className="sr-only" disabled={busy} onChange={(event) => { chooseVideo(event.target.files?.[0]); event.target.value = ''; }} />
          </label>
          {video && (
            <div className="flex flex-wrap items-start gap-4">
              <video src={video.url} controls playsInline className="aspect-[9/16] w-40 rounded-xl bg-[#062B2A] object-cover" />
              <p role={wrongShape ? 'alert' : 'status'} className={`min-w-0 flex-1 basis-56 ${wrongShape ? 'font-semibold text-[#B42318]' : 'text-[#546C68]'}`}>
                {wrongShape ? `Size doesn’t match. Your video is ${video.width} × ${video.height}; reels are upright. Needora will fill the frame and trim the edges, as shown here.` : 'This video fits.'}
              </p>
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
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy} onChange={(event) => { void choosePhoto(event.target.files?.[0]); event.target.value = ''; }} />
          </label>
          {unfit && <PictureFit item={unfit} shape="photo" busy={false} onFitted={keepPicture} onCancel={() => setUnfit(null)} />}
          {photo && !unfit && <img src={photo.url} alt="Your picture" className="aspect-[16/10] w-full max-w-sm rounded-xl object-cover" />}
        </>
      )}
      <label className="block font-semibold">{kind === 'reel' ? 'Caption (optional)' : 'What’s new?'}
        <textarea required={kind === 'update'} minLength={kind === 'update' ? 2 : undefined} maxLength={300} rows={3} value={text} onChange={(event) => setText(event.target.value)} className={field} />
      </label>
      {problem && <p role="alert" className="rounded-xl bg-[#FEF3F2] p-4 text-[#B42318]">{problem}</p>}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={busy || Boolean(unfit)} className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#0B7268] px-6 font-semibold text-white hover:bg-[#095A54] disabled:opacity-60">{busy && <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />} {busy ? 'Publishing…' : 'Publish'}</button>
        <button type="button" disabled={busy} onClick={onCancel} className="min-h-12 rounded-xl px-4 font-semibold text-[#546C68] hover:text-[#0C2422]">Cancel</button>
      </div>
    </form>
  );
}
