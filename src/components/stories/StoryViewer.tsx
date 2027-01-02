'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import styles from './Stories.module.css';

export interface Story { id: string; kind: 'photo' | 'video'; url: string; seconds: number; createdAt: string; expiresAt: string }

const SEEN = 'needora_seen_stories';
export const seenStories = (): string[] => { try { const list = JSON.parse(localStorage.getItem(SEEN) || '[]'); return Array.isArray(list) ? list : []; } catch { return []; } };
const markSeen = (id: string) => { try { localStorage.setItem(SEEN, JSON.stringify([...new Set([...seenStories(), id])].slice(-200))); } catch { /* Stories still play without storage. */ } };
export const sinceText = (date: string) => { const minutes = Math.max(1, Math.round((Date.now() - Date.parse(date)) / 60000)); return minutes < 60 ? `${minutes} min ago` : `${Math.round(minutes / 60)} ${Math.round(minutes / 60) === 1 ? 'hour' : 'hours'} ago`; };

/** Stories one after another, over the whole screen. Press the sides to move, and hold to pause. */
export default function StoryViewer({ stories, name, face, onClose }: { stories: Story[]; name: string; face?: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const bar = useRef<HTMLElement>(null);
  const [at, setAt] = useState(() => { const seen = seenStories(); return Math.max(0, stories.findIndex((story) => !seen.includes(story.id))); });
  const [held, setHeld] = useState(false);
  const [ready, setReady] = useState(false);
  const pressed = useRef(0);
  const story = stories[at];

  useEffect(() => { dialog.current?.showModal(); }, []);
  const go = (step: number) => { if (!stories[at + step]) { if (step > 0) onClose(); return; } setReady(false); setAt(at + step); };
  const next = useRef(go);
  next.current = go;

  useEffect(() => { markSeen(story.id); }, [story.id]);
  useEffect(() => {
    if (!ready) return;
    if (held) { video.current?.pause(); return; }
    // Phones refuse sound without a press; the story then plays silently.
    const clip = video.current;
    if (clip) void clip.play().catch(() => { clip.muted = true; return clip.play(); }).catch(() => undefined);
    let frame = 0, last = performance.now(), done = Number(bar.current?.dataset.done) || 0;
    const run = (now: number) => {
      done = clip ? clip.currentTime / (Number.isFinite(clip.duration) ? clip.duration : story.seconds) : done + Math.min(100, now - last) / (story.seconds * 1000);
      last = now;
      if (bar.current) { bar.current.dataset.done = String(done); bar.current.style.transform = `scaleX(${Math.min(1, done)})`; }
      if (done >= 1 || clip?.ended) return next.current(1);
      frame = requestAnimationFrame(run);
    };
    frame = requestAnimationFrame(run);
    return () => cancelAnimationFrame(frame);
  }, [ready, held, story.id, story.seconds]);

  return (
    <dialog ref={dialog} className={styles.viewer} aria-label={`Stories from ${name}`} onClose={onClose} onKeyDown={(event) => { if (event.key === 'ArrowRight') go(1); if (event.key === 'ArrowLeft') go(-1); }}>
      <div className={styles.screen}>
        {story.kind === 'video'
          ? <video key={story.id} ref={video} src={story.url} playsInline preload="auto" onLoadedData={() => setReady(true)} onError={() => go(1)} />
          : <img key={story.id} src={story.url} alt={`Story from ${name}`} draggable={false} onLoad={() => setReady(true)} onError={() => go(1)} />}
        <div className={styles.head}>
          <div className={styles.bars} aria-hidden="true">{stories.map((item, index) => <i key={item.id}>{index < at ? <b style={{ transform: 'none' }} /> : index === at && <b key={item.id} ref={bar} />}</i>)}</div>
          <p>{face && <img src={face} alt="" />}<strong>{name}</strong> <span>{sinceText(story.createdAt)}</span></p>
          <button type="button" aria-label="Close" onClick={() => dialog.current?.close()}><X aria-hidden="true" /></button>
        </div>
        {([-1, 1] as const).map((step) => (
          <button
            key={step} type="button" className={styles.side} data-side={step} aria-label={step > 0 ? 'Next story' : 'Previous story'}
            onPointerDown={() => { pressed.current = Date.now(); setHeld(true); }} onPointerUp={() => setHeld(false)} onPointerCancel={() => setHeld(false)} onPointerLeave={() => setHeld(false)} onContextMenu={(event) => event.preventDefault()}
            onClick={(event) => { if (event.detail === 0 || Date.now() - pressed.current < 350) go(step); }}
          >{stories[at + step] && (step > 0 ? <ChevronRight aria-hidden="true" /> : <ChevronLeft aria-hidden="true" />)}</button>
        ))}
      </div>
    </dialog>
  );
}
