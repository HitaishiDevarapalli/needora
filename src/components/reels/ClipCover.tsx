'use client';

import { useEffect, useRef, useState } from 'react';

/** Whether the picture on screen is one flat colour, as when a video fades in from white. */
function isBlank(video: HTMLVideoElement) {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 24;
  const pen = canvas.getContext('2d', { willReadFrequently: true });
  if (!pen) return false;
  pen.drawImage(video, 0, 0, 16, 24);
  const { data } = pen.getImageData(0, 0, 16, 24);
  const lights = Array.from({ length: data.length / 4 }, (_, at) => (data[at * 4] + data[at * 4 + 1] + data[at * 4 + 2]) / 3).sort((a, b) => a - b);
  // A logo or a few specks on white still count as empty.
  return lights[Math.floor(lights.length * 0.92)] - lights[Math.floor(lights.length * 0.08)] < 14;
}
const PLACES = [0.25, 0.5, 0.75];

/** A reel's video, standing on its first real picture until it plays. Give it something to lie on: it stays unseen while it has none. */
export default function ClipCover({ src, playing = false }: { src: string; playing?: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const tried = useRef(0);
  const [ready, setReady] = useState(false);
  // Reading the picture needs the file's own site to allow it. If it doesn't, the video is loaded the plain way.
  const [plain, setPlain] = useState(false);
  useEffect(() => {
    if (playing) void video.current?.play().catch(() => undefined);
    else video.current?.pause();
  }, [playing, plain]);
  const look = () => {
    const now = video.current;
    if (!now || ready || now.readyState < 2) return;
    let blank = false;
    try { blank = isBlank(now); } catch { /* A picture that can't be read is simply shown. */ }
    if (!blank) return setReady(true);
    if (playing || !Number.isFinite(now.duration) || tried.current >= PLACES.length) return;
    now.currentTime = now.duration * PLACES[tried.current];
    tried.current += 1;
  };
  return <video ref={video} src={`${src}#t=0.1`} key={String(plain)} crossOrigin={plain ? undefined : 'anonymous'} onError={() => setPlain(true)} muted loop playsInline preload="metadata" tabIndex={-1} data-ready={ready || undefined} onLoadedData={look} onSeeked={look} onTimeUpdate={look} />;
}
