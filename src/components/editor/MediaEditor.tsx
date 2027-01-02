'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Crop as CropIcon, FlipHorizontal2, Loader2, Pause, Play, RotateCcw, RotateCw, Scissors, SlidersHorizontal, Sparkles, Type, Volume2, VolumeX, X } from 'lucide-react';
import { LOOKS, PLAIN, WHOLE, drag, inside, leastZoom, makePainter, type Crop, type Look, type Painter, type Size } from '@/lib/picturePaint';
import { recordVideo, videoKind } from '@/lib/recordVideo';
import { addFonts, fontsReady, writeWords, type Words, type WordsPlace } from '@/lib/pictureWords';
import { SHAPES, type PictureShape } from '@/lib/pictureShapes';
import WordTools, { newWords } from './WordTools';
import styles from './MediaEditor.module.css';

/** What comes out. `free` lets the owner choose; `tall` is the shape of a phone, for reels and stories. */
export type EditorShape = PictureShape | 'tall' | 'free';
export interface Edited { file: File; seconds?: number; width: number; height: number }
type Tool = 'trim' | 'crop' | 'effects' | 'adjust' | 'words';

const RATIOS = [['Original', 0], ['Square', 1], ['4:5', 0.8], ['4:3', 4 / 3], ['16:9', 16 / 9], ['9:16', 9 / 16]] as const;
const TALL = { picture: { width: 1080, height: 1920 }, video: { width: 720, height: 1280 } };
const SLIDERS: [keyof Look, string, number][] = [['light', 'Light', -100], ['contrast', 'Contrast', -60], ['colour', 'Colour', -100], ['warm', 'Warmth', -100], ['fade', 'Fade', 0], ['edge', 'Dark edges', 0]];
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${(seconds % 60).toFixed(1).padStart(4, '0')}`;
const even = (value: number) => Math.max(2, Math.round(value / 2) * 2);
/** Storage takes 50 MB, so a bigger video is always made again, smaller. */
const MOST_BYTES = 48 * 1024 * 1024;

async function openPicture(file: File) {
  const picture = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, 2600 / Math.max(picture.width, picture.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);
  const pen = canvas.getContext('2d')!;
  // A see-through logo would turn black.
  pen.fillStyle = '#fff';
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.imageSmoothingQuality = 'high';
  pen.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  return canvas;
}

/** Crop, zoom, turn, effects and words for a photo; the same and trimming for a video. Opens over the page. */
export default function MediaEditor({ file, shape, round = false, seconds: limits = [3, 30], onDone, onCancel }: {
  file: File; shape: EditorShape; /** Shows the circle that the picture will be seen in. */ round?: boolean; /** Shortest and longest video. */ seconds?: [number, number];
  onDone: (edited: Edited) => void; onCancel: () => void;
}) {
  const film = file.type.startsWith('video/');
  const dialog = useRef<HTMLDialogElement>(null);
  const board = useRef<HTMLCanvasElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const painter = useRef<Painter>(null);
  const source = useRef<HTMLCanvasElement | null>(null);
  const sheet = useRef<HTMLCanvasElement | null>(null);
  const stopper = useRef<AbortController | null>(null);
  const [picture, setPicture] = useState<Size | null>(null);
  const [length, setLength] = useState(0);
  const [url, setUrl] = useState('');
  const [tool, setTool] = useState<Tool>(film ? 'trim' : 'crop');
  const [ratio, setRatio] = useState(0);
  const [crop, setCrop] = useState<Crop>(WHOLE);
  const [look, setLook] = useState<Look>(PLAIN);
  const [words, setWords] = useState<Words[]>([]);
  /** The writing that is being changed. */
  const [chosen, setChosen] = useState(0);
  const [letters, setLetters] = useState(0);
  const places = useRef<WordsPlace[]>([]);
  const ring = useRef<HTMLDivElement>(null);
  const [part, setPart] = useState<[number, number]>([0, 0]);
  const [sound, setSound] = useState(true);
  const [playing, setPlaying] = useState(true);
  const [strip, setStrip] = useState<string[]>([]);
  const [thumbs, setThumbs] = useState<string[]>([]);
  const [making, setMaking] = useState<number | null>(null);
  const [problem, setProblem] = useState('');
  const [shortest, longest] = limits;

  const frame = useMemo<Size>(() => {
    if (shape === 'tall') return film ? TALL.video : TALL.picture;
    if (shape !== 'free') return SHAPES[shape];
    if (!picture) return { width: 1000, height: 1000 };
    const wide = crop.turn % 2 ? picture.height : picture.width, high = crop.turn % 2 ? picture.width : picture.height;
    const want = ratio || wide / high;
    const scale = Math.min(1, 1800 / Math.max(Math.min(wide, high * want), Math.min(high, wide / want)));
    return { width: even(Math.min(wide, high * want) * scale), height: even(Math.min(high, wide / want) * scale) };
  }, [shape, film, picture, ratio, crop.turn]);
  const least = picture ? leastZoom(picture, frame, crop) : 1;

  useEffect(() => { dialog.current?.showModal(); return () => stopper.current?.abort(); }, []);

  // Opens the file.
  useEffect(() => {
    let live = true;
    const address = URL.createObjectURL(file);
    setUrl(address);
    if (!film) openPicture(file).then((canvas) => { if (!live) return; source.current = canvas; setPicture({ width: canvas.width, height: canvas.height }); }).catch(() => live && setProblem('This picture can’t be opened. Try a JPG or PNG photo.'));
    return () => { live = false; URL.revokeObjectURL(address); };
  }, [file, film]);

  // Small pictures along the trim line.
  useEffect(() => {
    if (!film || !length || !url) return;
    let live = true;
    const probe = document.createElement('video');
    probe.muted = true;
    probe.playsInline = true;
    probe.preload = 'auto';
    probe.src = url;
    const canvas = document.createElement('canvas');
    canvas.width = 72;
    canvas.height = 96;
    void (async () => {
      await new Promise((done) => { probe.onloadeddata = done; probe.onerror = done; });
      const made: string[] = [];
      for (let index = 0; index < 8 && live; index += 1) {
        await new Promise((done) => { probe.onseeked = done; setTimeout(done, 1500); probe.currentTime = (length * (index + 0.5)) / 8; });
        const scale = Math.max(72 / probe.videoWidth, 96 / probe.videoHeight) || 1;
        canvas.getContext('2d')!.drawImage(probe, 36 - (probe.videoWidth * scale) / 2, 48 - (probe.videoHeight * scale) / 2, probe.videoWidth * scale, probe.videoHeight * scale);
        made.push(canvas.toDataURL('image/jpeg', 0.6));
        if (live) setStrip([...made]);
      }
      probe.removeAttribute('src');
      probe.load();
    })();
    return () => { live = false; };
  }, [film, length, url]);

  // The same picture in every effect.
  useEffect(() => {
    if (tool !== 'effects' || !picture) return;
    const from = film ? video.current : source.current;
    if (!from) return;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const small = makePainter(canvas, [1, 1, 1]);
    if (!small) return;
    small.picture(from);
    setThumbs(LOOKS.map((item) => { small.paint(picture, { width: 128, height: 128 }, { ...WHOLE, turn: crop.turn }, item.look); return canvas.toDataURL('image/jpeg', 0.75); }));
    small.end();
  }, [tool, picture, film, crop.turn]);

  const state = useRef({ crop, look, part, making });
  state.current = { crop, look, part, making };
  useEffect(() => {
    const canvas = board.current;
    if (!canvas || !picture) return;
    const big = 900 / Math.max(frame.width, frame.height);
    canvas.width = Math.round(frame.width * Math.min(1, big));
    canvas.height = Math.round(frame.height * Math.min(1, big));
    painter.current ??= makePainter(canvas, film ? [0.016, 0.122, 0.118] : [1, 1, 1]);
    if (!painter.current) { setProblem('This browser can’t open the editor. Please use the latest Chrome.'); return; }
    const brush = painter.current;
    if (!film) brush.picture(source.current!, true);
    let id = 0;
    const run = () => {
      const now = state.current, clip = video.current;
      if (film && clip) {
        if (clip.currentTime >= now.part[1] - 0.03 || clip.currentTime < now.part[0] - 0.3) clip.currentTime = now.part[0];
        if (clip.readyState >= 2) brush.picture(clip);
      }
      brush.paint(picture, frame, now.crop, now.look);
      id = requestAnimationFrame(run);
    };
    run();
    return () => cancelAnimationFrame(id);
  }, [picture, frame, film]);
  useEffect(() => () => { painter.current?.end(); }, []);

  useEffect(() => {
    if (!picture) return;
    sheet.current ??= document.createElement('canvas');
    places.current = writeWords(sheet.current, frame, words);
    painter.current?.words(sheet.current);
    const place = places.current.find((item) => item.id === chosen), box = ring.current;
    if (!box) return;
    box.hidden = !place;
    if (place) Object.assign(box.style, { left: `${(place.x / frame.width) * 100}%`, top: `${(place.y / frame.height) * 100}%`, width: `${(place.wide / frame.width) * 100}%`, height: `${(place.high / frame.height) * 100}%`, transform: `translate(-50%, -50%) rotate(${place.turn}deg)` });
  }, [words, frame, picture, letters, chosen, tool]);
  // New letters arrive after they are first used, and the words are drawn again with them.
  useEffect(() => {
    addFonts();
    const again = () => setLetters((count) => count + 1);
    document.fonts.addEventListener('loadingdone', again);
    return () => document.fonts.removeEventListener('loadingdone', again);
  }, []);
  useEffect(() => { if (playing && making === null) void video.current?.play().catch(() => undefined); else video.current?.pause(); }, [playing, making, picture]);

  const shape2 = (next: Partial<Crop>) => setCrop((now) => {
    const joined = { ...now, ...next };
    if (!picture) return joined;
    return inside(picture, frame, { ...joined, zoom: Math.max(leastZoom(picture, frame, joined), Math.min(5, joined.zoom)) });
  });
  useEffect(() => { shape2({}); }, [frame]); // eslint-disable-line react-hooks/exhaustive-deps

  // One finger moves the picture, two fingers zoom it, and the mouse wheel zooms too.
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const change = (next: (old: Words) => Partial<Words>) => setWords((all) => all.map((item) => (item.id === chosen ? { ...item, ...next(item) } : item)));
  /** True while the corner of the chosen words is held: that makes them bigger and turns them. */
  const corner = useRef(false);
  const press = (event: React.PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    fingers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    corner.current = (event.target as HTMLElement).dataset.corner !== undefined;
    if (tool !== 'words' || corner.current || fingers.current.size > 1) return;
    const box = board.current!.getBoundingClientRect(), scale = frame.width / box.width;
    const x = (event.clientX - box.left) * scale, y = (event.clientY - box.top) * scale;
    const hit = [...places.current].reverse().find((place) => {
      const turn = (-place.turn * Math.PI) / 180, dx = x - place.x, dy = y - place.y;
      // Small words still get a place big enough for a finger.
      return Math.abs(dx * Math.cos(turn) - dy * Math.sin(turn)) < Math.max(place.wide / 2, 22 * scale) && Math.abs(dx * Math.sin(turn) + dy * Math.cos(turn)) < Math.max(place.high / 2, 22 * scale);
    });
    if (hit) setChosen(hit.id);
  };
  const stretch = (grew: number, turned: number) => change((old) => ({ size: Math.max(0, Math.min(100, ((0.03 + (old.size / 100) ** 1.4 * 0.24) * grew - 0.03 > 0 ? (((0.03 + (old.size / 100) ** 1.4 * 0.24) * grew - 0.03) / 0.24) ** (1 / 1.4) * 100 : 0))), turn: ((old.turn + turned + 540) % 360) - 180 }));
  const move = (event: React.PointerEvent) => {
    const before = fingers.current.get(event.pointerId);
    if (!before || !picture || making !== null) return;
    const box = board.current!.getBoundingClientRect();
    const now = { x: event.clientX, y: event.clientY };
    const all = [...fingers.current.values()];
    if (all.length === 2) {
      const other = all.find((finger) => finger !== before)!;
      const grew = Math.hypot(now.x - other.x, now.y - other.y) / Math.max(20, Math.hypot(before.x - other.x, before.y - other.y));
      const turned = (Math.atan2(now.y - other.y, now.x - other.x) - Math.atan2(before.y - other.y, before.x - other.x)) * (180 / Math.PI);
      if (tool === 'words' && words.length) stretch(grew, turned); else shape2({ zoom: crop.zoom * grew });
    } else if (tool === 'words' && corner.current) {
      const place = places.current.find((item) => item.id === chosen);
      if (place) {
        const centre = { x: box.left + (place.x / frame.width) * box.width, y: box.top + (place.y / frame.height) * box.height };
        stretch(Math.hypot(now.x - centre.x, now.y - centre.y) / Math.max(8, Math.hypot(before.x - centre.x, before.y - centre.y)), (Math.atan2(now.y - centre.y, now.x - centre.x) - Math.atan2(before.y - centre.y, before.x - centre.x)) * (180 / Math.PI));
      }
    } else if (tool === 'words' && words.length) {
      change((old) => ({ x: Math.max(0.05, Math.min(0.95, old.x + (now.x - before.x) / box.width)), y: Math.max(0.04, Math.min(0.96, old.y + (now.y - before.y) / box.height)) }));
    } else setCrop((old) => drag(picture, frame, old, (now.x - before.x) / box.width, (now.y - before.y) / box.height));
    fingers.current.set(event.pointerId, now);
  };

  const cut = (next: [number, number]) => { setPart(next); setPlaying(true); };
  const changed = JSON.stringify([crop, look, words]) !== JSON.stringify([WHOLE, PLAIN, []]);
  const taken = part[1] - part[0];
  const touched = changed || (film && (part[0] > 0 || part[1] < length || !sound || (shape === 'free' && ratio > 0)));
  const reset = () => { setCrop(WHOLE); setLook(PLAIN); setWords([]); setRatio(0); setSound(true); setPart([0, Math.min(length, longest)]); };

  const finish = async () => {
    if (!picture) return;
    setProblem('');
    const said = words.some((item) => item.text.trim());
    if (said) {
      await fontsReady(words);
      writeWords(sheet.current!, frame, words);
      painter.current?.words(sheet.current!);
    }
    const written = said ? sheet.current : null;
    if (film) {
      // Nothing was changed, so the video goes up as it is, at its full quality.
      if (!touched && file.size <= MOST_BYTES && ['video/mp4', 'video/webm'].includes(file.type)) return onDone({ file, seconds: Math.ceil(length - 0.05), ...picture });
      stopper.current = new AbortController();
      setMaking(0);
      try {
        const made = await recordVideo({ url, name: file.name, from: part[0], to: part[1], sound, picture, frame, crop, look, words: written, signal: stopper.current.signal, onProgress: setMaking });
        onDone({ file: made, seconds: Math.max(shortest, Math.min(longest, Math.round(taken))), ...frame });
      } catch (error) {
        if (!(error instanceof DOMException && error.name === 'AbortError')) setProblem(error instanceof Error && error.message ? error.message : 'We couldn’t make this video. Please try again.');
      }
      setMaking(null);
      return;
    }
    setMaking(0);
    const canvas = document.createElement('canvas');
    canvas.width = frame.width;
    canvas.height = frame.height;
    const brush = makePainter(canvas, [1, 1, 1]);
    if (!brush || !source.current) { setMaking(null); return setProblem('We couldn’t save this picture. Please try again.'); }
    brush.picture(source.current, true);
    if (written) brush.words(written);
    brush.paint(picture, frame, crop, look);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.9));
    brush.end();
    setMaking(null);
    if (!blob) return setProblem('We couldn’t save this picture. Please try again.');
    onDone({ file: new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' }), ...frame });
  };

  const measure = (clip: HTMLVideoElement) => {
    if (picture || clip.readyState < 2) return;
    // A video recorded in a browser doesn't know its own length until its end has been looked at.
    if (!Number.isFinite(clip.duration)) { clip.currentTime = 1e7; return; }
    if (clip.duration < shortest - 0.05) return setProblem(`This video is ${clip.duration.toFixed(1)} seconds long. It has to be at least ${shortest} seconds.`);
    setLength(clip.duration);
    setPart([0, Math.min(clip.duration, longest)]);
    setPicture({ width: clip.videoWidth, height: clip.videoHeight });
    clip.currentTime = 0;
  };
  const tools: [Tool, string, typeof Type][] = [...(film ? [['trim', 'Trim', Scissors] as [Tool, string, typeof Type]] : []), ['crop', 'Crop', CropIcon], ['effects', 'Effects', Sparkles], ['adjust', 'Adjust', SlidersHorizontal], ['words', 'Text', Type]];
  const slider = (label: string, value: number, low: number, high: number, step: number | 'any', shown: string, change: (value: number) => void) => (
    <label key={label} className={styles.slider}><span>{label}</span><input type="range" min={low} max={high} step={step} value={value} aria-valuetext={shown} onChange={(event) => change(Number(event.target.value))} /><output>{shown}</output></label>
  );
  const tooSmall = !film && picture && shape !== 'free' && Math.min(picture.width / frame.width, picture.height / frame.height) < 0.5;
  const busy = making !== null;

  return (
    <dialog ref={dialog} className={styles.editor} aria-label={film ? 'Edit video' : 'Edit photo'} onCancel={(event) => { event.preventDefault(); if (busy) stopper.current?.abort(); else onCancel(); }} onClick={(event) => event.stopPropagation()}>
      <header className={styles.top}>
        <button type="button" className={styles.round} aria-label="Close without saving" disabled={busy && !film} onClick={() => { stopper.current?.abort(); onCancel(); }}><X aria-hidden="true" /></button>
        <h2>{film ? 'Edit video' : 'Edit photo'}</h2>
        <button type="button" className={styles.reset} disabled={busy || !touched} onClick={reset}><RotateCcw aria-hidden="true" /> Reset</button>
        <button type="button" className={styles.done} disabled={!picture || busy || (film && taken < shortest - 0.05)} onClick={() => void finish()}>{busy && <Loader2 className="animate-spin" aria-hidden="true" />} Done</button>
      </header>

      <div className={styles.stage}>
        <div
          className={styles.frame} style={{ '--ratio': frame.width / frame.height } as React.CSSProperties} data-round={round || undefined} data-tool={tool}
          onPointerDown={press}
          onPointerMove={move} onPointerUp={(event) => fingers.current.delete(event.pointerId)} onPointerCancel={(event) => fingers.current.delete(event.pointerId)}
          onWheel={(event) => { if (!busy) shape2({ zoom: crop.zoom * Math.exp(-event.deltaY * 0.0015) }); }}
        >
          <canvas ref={board} role="img" aria-label="How it will look" />
          {tool === 'crop' && <i className={styles.grid} aria-hidden="true" />}
          {tool === 'words' && <div ref={ring} className={styles.ring} hidden><i data-corner aria-hidden="true" /></div>}
          {round && <i className={styles.circle} aria-hidden="true" />}
        </div>
        {!picture && !problem && <Loader2 className={`${styles.wait} animate-spin`} aria-label="Opening" />}
        {film && url && (
          <video
            ref={video} src={url} muted playsInline preload="auto" className={styles.hidden} aria-hidden="true"
            onLoadedData={(event) => measure(event.currentTarget)} onDurationChange={(event) => measure(event.currentTarget)}
            onError={() => setProblem('This video can’t be opened. Try another one.')}
          />
        )}
        {busy && film && (
          <div className={styles.making} role="status">
            <strong>Making your video… {Math.round((making || 0) * 100)}%</strong>
            <progress max={1} value={making || 0} />
            <p>Keep this page open. It takes about {Math.ceil(taken)} seconds.</p>
            <button type="button" onClick={() => stopper.current?.abort()}>Stop</button>
          </div>
        )}
      </div>

      <div className={styles.tools}>
        {problem && <p role="alert" className={styles.problem}>{problem}</p>}
        {tooSmall && !problem && <p className={styles.note}>This picture is small, so it may look a little blurred. A larger photo is better.</p>}
        <div className={styles.panel} aria-disabled={busy || undefined}>
          {tool === 'trim' && length > 0 && (
            <div className={styles.trim}>
              <button type="button" className={styles.round} aria-label={playing ? 'Pause' : 'Play'} onClick={() => setPlaying(!playing)}>{playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}</button>
              <div className={styles.strip} style={{ '--from': `${(part[0] / length) * 100}%`, '--to': `${(part[1] / length) * 100}%` } as React.CSSProperties}>
                <div aria-hidden="true">{strip.map((image, index) => <img key={index} src={image} alt="" />)}</div>
                <input type="range" aria-label="Start" min={0} max={length} step={0.1} value={part[0]} aria-valuetext={clock(part[0])} style={{ zIndex: part[0] > length / 2 ? 2 : 1 }} onChange={(event) => { const from = Math.min(Number(event.target.value), length - shortest); cut([from, Math.max(from + shortest, Math.min(part[1], from + longest))]); }} />
                <input type="range" aria-label="End" min={0} max={length} step={0.1} value={part[1]} aria-valuetext={clock(part[1])} style={{ zIndex: 1 }} onChange={(event) => { const to = Math.max(Number(event.target.value), shortest); cut([Math.min(to - shortest, Math.max(part[0], to - longest)), to]); }} />
              </div>
              <button type="button" className={styles.round} aria-pressed={!sound} aria-label={sound ? 'Remove the sound' : 'Keep the sound'} onClick={() => setSound(!sound)}>{sound ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}</button>
              <p>{clock(part[0])} to {clock(part[1])} · <b>{taken.toFixed(1)} seconds</b>{length > longest && `, ${longest} at most`}{!sound && ' · no sound'}</p>
            </div>
          )}
          {tool === 'crop' && (
            <>
              {shape === 'free' && <div className={styles.chips} role="group" aria-label="Shape">{RATIOS.map(([name, value]) => <button key={name} type="button" aria-pressed={ratio === value} onClick={() => setRatio(value)}>{name}</button>)}</div>}
              {slider('Zoom', crop.zoom, least, 5, 'any', `${crop.zoom.toFixed(1)}×`, (zoom) => shape2({ zoom }))}
              {slider('Straighten', crop.tilt, -30, 30, 0.5, `${crop.tilt}°`, (tilt) => shape2({ tilt }))}
              <div className={styles.chips}>
                <button type="button" onClick={() => shape2({ turn: (crop.turn + 1) % 4, x: 0, y: 0 })}><RotateCw aria-hidden="true" /> Turn</button>
                <button type="button" aria-pressed={crop.flip} onClick={() => shape2({ flip: !crop.flip })}><FlipHorizontal2 aria-hidden="true" /> Flip</button>
                {least < 0.99 && <button type="button" aria-pressed={crop.zoom <= least + 0.005} onClick={() => shape2({ zoom: crop.zoom <= least + 0.005 ? 1 : least, x: 0, y: 0 })}>Show all of it</button>}
              </div>
              <p className={styles.hint}>Drag the {film ? 'video' : 'picture'} to move it.</p>
            </>
          )}
          {tool === 'effects' && (
            <div className={styles.looks} role="group" aria-label="Effects">
              {LOOKS.map((item, index) => <button key={item.name} type="button" aria-pressed={JSON.stringify(item.look) === JSON.stringify(look)} onClick={() => setLook(item.look)}>{thumbs[index] ? <img src={thumbs[index]} alt="" /> : <i />}<span>{item.name}</span></button>)}
            </div>
          )}
          {tool === 'adjust' && <div className={styles.sliders}>{SLIDERS.map(([key, name, low]) => slider(name, look[key], low, 100, 1, String(look[key]), (value) => setLook({ ...look, [key]: value })))}</div>}
          {tool === 'words' && (
            <WordTools words={words} chosen={chosen} slider={slider} onChoose={setChosen} onChange={setWords} />
          )}
        </div>
        <nav className={styles.tabs} aria-label="Tools">{tools.map(([id, name, Icon]) => <button key={id} type="button" aria-pressed={tool === id} disabled={busy} onClick={() => { setTool(id); if (id === 'words' && !words.length) { const first = newWords([]); setWords([first]); setChosen(first.id); } }}><Icon aria-hidden="true" /> {name}</button>)}</nav>
        {film && touched && !videoKind() && <p className={styles.note}>This browser can’t edit videos. Please use the latest Chrome.</p>}
      </div>
    </dialog>
  );
}
