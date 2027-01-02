'use client';

import { useCallback, useEffect, useState } from 'react';
import { Loader2, Plus } from 'lucide-react';
import MediaEditor, { type Edited } from '@/components/editor/MediaEditor';
import StoryRing from '@/components/stories/StoryRing';
import StoryViewer, { type Story } from '@/components/stories/StoryViewer';
import { dropFile, sendFile, type SentFile } from '@/lib/sendFile';
import stories from '@/components/stories/Stories.module.css';

const leftText = (date: string) => { const hours = Math.ceil((Date.parse(date) - Date.now()) / 3600000); return hours <= 1 ? 'Less than 1 hour left' : `${hours} hours left`; };

/** The owner's stories: add one from a photo or a video, see what is up now, and take one down. */
export default function StoryDesk({ name }: { name: string }) {
  const [list, setList] = useState<Story[] | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [open, setOpen] = useState<Story | null>(null);
  const [busy, setBusy] = useState('');
  const [problem, setProblem] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    const response = await fetch('/api/stories?mine=1', { cache: 'no-store' }).catch(() => null);
    const data = await response?.json().catch(() => null);
    if (response?.ok) setList(data.stories); else { setList([]); setProblem(data?.error || 'Your stories couldn’t be loaded. Please refresh the page.'); }
  }, []);
  useEffect(() => { void Promise.resolve().then(load); }, [load]);

  const publish = async (edited: Edited) => {
    setFile(null);
    setBusy('add');
    setProblem('');
    setNotice('');
    let sent: SentFile | undefined;
    try {
      const kind = edited.file.type.startsWith('video/') ? 'video' : 'photo';
      sent = await sendFile(edited.file);
      const response = await fetch('/api/stories', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind, storageKey: sent.storageKey, seconds: kind === 'video' ? edited.seconds : 6 }) });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error || 'Your story wasn’t added. Please try again.');
      setNotice('Your story is up. Customers can see it for 24 hours.');
      await load();
    } catch (error) {
      if (sent) await dropFile(sent);
      setProblem(error instanceof Error ? error.message : 'Your story wasn’t added. Please try again.');
    }
    setBusy('');
  };
  const remove = async (story: Story) => {
    if (!window.confirm('Remove this story?')) return;
    setBusy(story.id);
    setNotice('');
    const response = await fetch('/api/stories?id=' + story.id, { method: 'DELETE' }).catch(() => null);
    if (!response?.ok) setProblem((await response?.json().catch(() => null))?.error || 'The story wasn’t removed. Please try again.');
    await load();
    setBusy('');
  };

  return (
    <section className="mb-9 border-b border-[#DAE5E1] pb-9" aria-labelledby="stories-title">
      <h2 id="stories-title" className="text-xl font-bold">Stories</h2>
      <p className="mb-5 mt-1 text-[15px] text-[#546C68]">A photo or a video up to 30 seconds. It shows as a bright ring around your picture, and goes away by itself after 24 hours.</p>
      <ul className={stories.mine}>
        <li>
          <label className={stories.add}>
            <span className={stories.disc}>{busy === 'add' ? <Loader2 className="h-7 w-7 animate-spin" aria-hidden="true" /> : <Plus className="h-8 w-8" aria-hidden="true" />}</span>
            <span role="status">{busy === 'add' ? 'Uploading…' : 'Add a story'}</span>
            <input type="file" accept="image/jpeg,image/png,image/webp,video/*" className="sr-only" disabled={Boolean(busy)} onChange={(event) => { const chosen = event.target.files?.[0]; event.target.value = ''; if (chosen) { setProblem(''); setFile(chosen); } }} />
          </label>
        </li>
        {list?.map((story) => (
          <li key={story.id}>
            <button type="button" className={stories.disc} aria-label={`Open story, ${leftText(story.expiresAt)}`} onClick={() => setOpen(story)}>
              {story.kind === 'video' ? <video src={story.url + '#t=0.1'} muted playsInline preload="metadata" /> : <img src={story.url} alt="" />}
              <StoryRing count={1} seen={false} />
            </button>
            <span className="leading-snug text-[#546C68]">{leftText(story.expiresAt)}</span>
            <button type="button" disabled={Boolean(busy)} onClick={() => void remove(story)} className="-mt-2 min-h-9 px-2 font-semibold text-[#B42318] hover:underline disabled:opacity-50">{busy === story.id ? 'Removing…' : 'Remove'}</button>
          </li>
        ))}
      </ul>
      {notice && <p role="status" className="mt-4 font-semibold text-[#0B7268]">{notice}</p>}
      {problem && <p role="alert" className="mt-4 rounded-xl bg-[#FEF3F2] p-4 text-[#B42318]">{problem}</p>}
      {file && <MediaEditor file={file} shape="tall" onDone={(edited) => void publish(edited)} onCancel={() => setFile(null)} />}
      {open && <StoryViewer stories={[open]} name={name} onClose={() => setOpen(null)} />}
    </section>
  );
}
