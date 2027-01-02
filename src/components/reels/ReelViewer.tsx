'use client';

import { reelPath, signInPath } from '@/lib/urls';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Bookmark, ChevronDown, ChevronUp, Heart, MessageCircle, Play, Send, Volume2, VolumeX, X } from 'lucide-react';
import BookingModal from '@/components/BookingModal';
import { getClientAuthSession } from '@/lib/auth/clientSessionCache';
import { houseHref } from '@/lib/catalog/needoraReels';
import { noteTaste, topicsOf } from '@/lib/reelTaste';
import { addVideoComment, getCurrentUser, noteSaved, toggleVideoLike, type StoredVideo } from '@/lib/storage';
import { isClip } from './reels';
import styles from './ReelViewer.module.css';

type Reel = StoredVideo & { reelType?: string };
const LIKED = 'needora_liked_clips';
const QUIET = 'needora_reels_quiet';

/** Instagram and YouTube Shorts style: full screen, one reel at a time. */
export default function ReelViewer({ reels: given, startId, onClose }: { reels: Reel[]; startId: string; onClose: () => void }) {
  const [reels, setReels] = useState(given);
  const [index, setIndex] = useState(() => Math.max(0, given.findIndex((reel) => reel.id === startId)));
  // With sound, as the reel was tapped. A browser that refuses (a link opened from outside) plays it without, and says so.
  const [muted, setMuted] = useState(() => { try { return localStorage.getItem(QUIET) === '1'; } catch { return false; } });
  const [refused, setRefused] = useState(false);
  const sound = useCallback(() => setMuted((now) => {
    try { localStorage.setItem(QUIET, now ? '0' : '1'); } catch { /* Private browsing. */ }
    return !now;
  }), []);
  const blocked = useCallback(() => { setMuted(true); setRefused(true); }, []);
  const [paused, setPaused] = useState(false);
  const [userId, setUserId] = useState('');
  const [saved, setSaved] = useState<string[]>([]);
  const [liked, setLiked] = useState<string[]>([]);
  const [comments, setComments] = useState(false);
  const [text, setText] = useState('');
  const [enquiry, setEnquiry] = useState<Reel | null>(null);
  const [message, setMessage] = useState<{ text: string; signIn?: boolean } | null>(null);
  const [burst, setBurst] = useState(0);
  const [opened, setOpened] = useState('');
  const feed = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLElement>(null);
  const lastTap = useRef(-1000);
  const singleTap = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // After the last reel comes the first again. Each lap is added just before it is needed.
  const [laps, setLaps] = useState(given.length > 1 ? 2 : 1);
  const slides = useMemo(() => Array.from({ length: laps }, () => reels).flat(), [laps, reels]);
  const reel = slides[index];

  useEffect(() => {
    setSaved(getCurrentUser()?.savedReels || []);
    try { setLiked([JSON.parse(localStorage.getItem(LIKED) || '[]')].flat().map(String)); } catch { /* Nothing readable was kept. */ }
    void getClientAuthSession().then((state) => setUserId(state?.session?.userId || '')).catch(() => {});
    const page = document.documentElement;
    const before = page.style.overflow;
    page.style.overflow = 'hidden';
    feed.current?.focus({ preventScroll: true });
    return () => { page.style.overflow = before; };
  }, []);

  const go = useCallback((to: number, smooth = true) => {
    const box = feed.current;
    if (box) box.scrollTo({ top: to * box.clientHeight, behavior: smooth ? 'smooth' : 'auto' });
  }, []);
  // Opens on the chosen reel, before the first picture is drawn.
  const first = useRef(index);
  useEffect(() => { go(first.current, false); }, [go]);

  useEffect(() => {
    setPaused(false);
    setComments(false);
    const url = new URL(window.location.href);
    if (/^\/(reels|videos)$/.test(url.pathname)) {
      url.searchParams.set('reel', slides[index].id);
      window.history.replaceState(window.history.state, '', url);
    }
    if (reels.length > 1 && index >= slides.length - 2) setLaps((now) => now + 1);
    // Watching for a few seconds says more than scrolling past.
    const topics = topicsOf(slides[index]);
    const timers = [3000, 9000].map((wait) => setTimeout(() => { if (!document.hidden) noteTaste(topics, 1); }, wait));
    return () => timers.forEach(clearTimeout);
    // Only a new reel changes the address, not a new like on it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  useEffect(() => {
    const keys = (event: KeyboardEvent) => {
      if ((event.target as HTMLElement).closest('input, textarea, select') || enquiry) return;
      if (event.key === 'Escape') { if (comments) setComments(false); else onClose(); }
      else if (event.key === 'ArrowDown') { event.preventDefault(); go(Math.min(index + 1, slides.length - 1)); }
      else if (event.key === 'ArrowUp') { event.preventDefault(); go(Math.max(index - 1, 0)); }
      else if (event.key === 'm') { setRefused(false); sound(); }
    };
    window.addEventListener('keydown', keys);
    return () => window.removeEventListener('keydown', keys);
  }, [comments, enquiry, go, index, onClose, slides.length]);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), message.signIn ? 6000 : 2500);
    return () => clearTimeout(timer);
  }, [message]);

  const failed = (error: unknown, fallback: string) => {
    const why = error instanceof Error ? error.message : fallback;
    setMessage(/sign in/i.test(why) ? { text: 'Sign in first.', signIn: true } : { text: why });
  };
  const like = async (row: Reel, onlyAdd = false) => {
    // Needora's own clips are not in the database, so a like on one is kept on this phone or computer.
    if (houseHref(row.id)) {
      const on = onlyAdd || !liked.includes(row.id);
      const next = on ? [...new Set([...liked, row.id])] : liked.filter((id) => id !== row.id);
      setLiked(next);
      try { localStorage.setItem(LIKED, JSON.stringify(next)); } catch { /* Private browsing: kept until the page closes. */ }
      if (on) noteTaste(topicsOf(row), 3);
      return;
    }
    if (onlyAdd && userId && row.likes.includes(userId)) return;
    try {
      const added = await toggleVideoLike(row.id, userId);
      const mine = userId || 'me';
      if (added) noteTaste(topicsOf(row), 3);
      setReels((all) => all.map((item) => (item.id === row.id ? { ...item, likes: added ? [...new Set([...item.likes, mine])] : item.likes.filter((id) => id !== mine) } : item)));
    } catch (error) {
      failed(error, 'Your like could not be saved.');
    }
  };
  const save = async (row: Reel) => {
    const next = !saved.includes(row.id);
    const response = await fetch('/api/account/saved', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'save', entityType: 'reel', entityId: row.id, value: next }) }).catch(() => null);
    if (response?.status === 401) return setMessage({ text: 'Sign in to save reels.', signIn: true });
    if (!response?.ok) return setMessage({ text: 'This reel could not be saved.' });
    noteSaved('savedReels', row.id, next);
    if (next) noteTaste(topicsOf(row), 3);
    setSaved((all) => (next ? [...all, row.id] : all.filter((id) => id !== row.id)));
    setMessage({ text: next ? 'Saved to your account' : 'Removed from saved' });
  };
  const share = async (row: Reel) => {
    const url = `${window.location.origin}${reelPath(row)}`;
    if (navigator.share) return void navigator.share({ title: row.title, url }).catch(() => {});
    await navigator.clipboard.writeText(url).then(() => setMessage({ text: 'Link copied' })).catch(() => setMessage({ text: url }));
  };
  const comment = async (event: React.FormEvent) => {
    event.preventDefault();
    const words = text.trim();
    if (!words) return;
    try {
      const name = getCurrentUser()?.name || 'You';
      await addVideoComment(reel.id, name, words);
      setReels((all) => all.map((item) => (item.id === reel.id ? { ...item, comments: [...item.comments, { id: crypto.randomUUID(), userName: name, userPhone: '', text: words, createdAt: new Date().toISOString() }] } : item)));
      setText('');
    } catch (error) {
      failed(error, 'Your comment could not be posted.');
    }
  };
  // One tap pauses, two taps like.
  const tap = (row: Reel, at: number) => {
    clearTimeout(singleTap.current);
    if (at - lastTap.current < 280) {
      lastTap.current = -1000;
      setBurst((n) => n + 1);
      void like(row, true);
      return;
    }
    lastTap.current = at;
    singleTap.current = setTimeout(() => setPaused((now) => !now), 280);
  };

  const showProgress = (part: number) => {
    if (bar.current) bar.current.style.transform = `scaleX(${part})`;
  };

  if (!reel) return null;
  return (
    <div className={`${styles.viewer} ${comments ? styles.withComments : ''}`} role="dialog" aria-modal="true" aria-label="Reels">
      <button type="button" className={styles.corner} style={{ left: 16 }} onClick={onClose} aria-label="Close reels"><ArrowLeft /></button>
      {isClip(reel.videoUrl) && !comments && (
        <button type="button" className={`${styles.corner} ${refused && muted ? styles.ask : ''}`} style={{ right: 16 }} onClick={() => { setRefused(false); sound(); }} aria-label={muted ? 'Turn sound on' : 'Turn sound off'}>{muted ? <VolumeX /> : <Volume2 />}{refused && muted && 'Tap for sound'}</button>
      )}

      <div
        ref={feed}
        className={styles.feed}
        tabIndex={-1}
        onScroll={(event) => {
          const box = event.currentTarget;
          const at = Math.round(box.scrollTop / box.clientHeight);
          if (at !== index && slides[at]) setIndex(at);
        }}
      >
        {slides.map((row, at) => {
          const active = at === index;
          // Needora's own clips have no business to contact and nothing saved about them.
          const house = houseHref(row.id);
          const mine = house ? liked.includes(row.id) : row.likes.includes(userId || 'me');
          return (
            <section key={at} className={styles.slide} aria-label={row.title} inert={!active}>
              <div className={styles.frame}>
                {/* Only the reel on screen is downloaded; its neighbours show their cover. */}
                {isClip(row.videoUrl) && active
                  ? <Clip src={row.videoUrl} poster={row.thumbnailUrl} muted={muted} paused={paused || Boolean(enquiry)} onProgress={showProgress} onBlocked={blocked} />
                  : Math.abs(at - index) < 3 && (row.thumbnailUrl || !isClip(row.videoUrl)) && <img src={row.thumbnailUrl || row.videoUrl} alt="" className={styles.media} onLoad={(event) => fit(event.currentTarget, event.currentTarget.naturalWidth, event.currentTarget.naturalHeight)} />}
                <button type="button" className={styles.tap} onClick={(event) => tap(row, event.timeStamp)} aria-label={paused ? 'Play' : 'Pause'}>{active && paused && isClip(row.videoUrl) && <Play fill="currentColor" />}</button>
                {active && burst > 0 && <Heart key={burst} className={styles.heart} aria-hidden="true" />}
                <div className={styles.about}>
                  <Link href={house || `/shops/${row.merchantId}`} className={styles.shop}><span className={styles.avatar} aria-hidden="true">{row.merchantName?.slice(0, 1).toUpperCase()}</span>{row.merchantName}</Link>
                  <button type="button" className={styles.caption} aria-expanded={opened === row.id} onClick={() => setOpened(opened === row.id ? '' : row.id)}>
                    <span className={opened === row.id ? undefined : styles.short}>{row.caption || row.title}</span>
                  </button>
                  <div className={styles.links}>
                    {house ? <Link href={house}>See {row.category}</Link> : <>
                    <Link href={`/shops/${row.merchantId}`}>{row.reelType === 'service' ? 'View services' : 'View shop'}</Link>
                    <button type="button" onClick={() => { noteTaste(topicsOf(row), 4); setEnquiry(row); }}>Send enquiry</button>
                    </>}
                  </div>
                </div>
                <div className={styles.rail}>
                  <button type="button" className={styles.love} aria-pressed={mine} aria-label={mine ? 'Unlike' : 'Like'} onClick={() => void like(row)}><Heart />{house ? (mine ? 'Liked' : 'Like') : row.likes.length || 'Like'}</button>
                  {!house && <button type="button" aria-label="Comments" onClick={() => setComments(!comments)}><MessageCircle />{row.comments.length || 'Comment'}</button>}
                <button type="button" onClick={() => void share(row)}><Send />Share</button>
                {!house && <button type="button" aria-pressed={saved.includes(row.id)} onClick={() => void save(row)}><Bookmark />{saved.includes(row.id) ? 'Saved' : 'Save'}</button>}
              </div>
                {active && isClip(row.videoUrl) && <div className={styles.progress} aria-hidden="true"><i ref={bar} style={{ transform: 'scaleX(0)' }} /></div>}
              </div>
            </section>
          );
        })}
      </div>

      {!comments && (
        <div className={styles.steps}>
          <button type="button" aria-label="Previous reel" disabled={index === 0} onClick={() => go(index - 1)}><ChevronUp /></button>
          <button type="button" aria-label="Next reel" disabled={index === slides.length - 1} onClick={() => go(index + 1)}><ChevronDown /></button>
        </div>
      )}
      {comments && (
        <aside className={styles.comments} aria-label="Comments">
          <header><h2>Comments{reel.comments.length > 0 && ` (${reel.comments.length})`}</h2><button type="button" onClick={() => setComments(false)} aria-label="Close comments"><X size={21} /></button></header>
          <ul>
            {!reel.comments.length && <li className={styles.none}>No comments yet. Be the first to write one.</li>}
            {reel.comments.map((row) => (
              <li key={row.id}><i aria-hidden="true">{row.userName?.trim().slice(0, 1).toUpperCase() || 'N'}</i><strong>{row.userName}<small>{new Date(row.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</small></strong><span>{row.text}</span></li>
            ))}
          </ul>
          <form onSubmit={comment}>
            <input value={text} onChange={(event) => setText(event.target.value)} maxLength={500} placeholder="Add a comment" aria-label="Add a comment" />
            <button disabled={!text.trim()}>Post</button>
          </form>
        </aside>
      )}
      {message && (
        <p role="status" className={styles.toast}>
          {message.text} {message.signIn && <Link href={signInPath(reelPath(reel))}>Sign in</Link>}
        </p>
      )}
      {enquiry && (
        <BookingModal
          isOpen
          businessId={enquiry.merchantId}
          businessName={enquiry.merchantName}
          category={enquiry.category}
          onClose={() => setEnquiry(null)}
          onOrderPlaced={() => { setEnquiry(null); setMessage({ text: 'Your enquiry was sent' }); }}
        />
      )}
    </div>
  );
}

/** A square or wide picture is shown whole. An upright one fills the screen on a phone. */
const fit = (media: HTMLElement, width: number, height: number) => media.classList.toggle(styles.wide, height > 0 && width / height > (window.innerWidth <= 700 ? 1 : 0.7));

function Clip({ src, poster, muted, paused, onProgress, onBlocked }: { src: string; poster?: string; muted: boolean; paused: boolean; onProgress: (part: number) => void; onBlocked: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (paused) video.current?.pause();
    else void video.current?.play().catch((error: Error) => { if (error.name === 'NotAllowedError') onBlocked(); });
  }, [paused, muted, onBlocked]);
  return (
    <video
      ref={video}
      src={src}
      poster={poster || undefined}
      className={styles.media}
      muted={muted}
      autoPlay
      loop
      playsInline
      onLoadedMetadata={(event) => fit(event.currentTarget, event.currentTarget.videoWidth, event.currentTarget.videoHeight)}
      onTimeUpdate={(event) => {
        const { currentTime, duration } = event.currentTarget;
        if (duration) onProgress(currentTime / duration);
      }}
    />
  );
}
