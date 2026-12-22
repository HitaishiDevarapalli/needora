'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Pause, Play, Volume2, VolumeX } from 'lucide-react';
import type { ReelSprite } from '@/lib/editorial-reels';

/** Replays the exact selected homepage tile; its crop changes only on resize. */
export default function SpriteReelPlayer({ src, poster, sprite, silent = false }: { src: string; poster?: string; sprite: ReelSprite; silent?: boolean }) {
  const viewport = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(true);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [crop, setCrop] = useState<CSSProperties>({ width: `${sprite.columns * 100}%`, height: `${sprite.rows * 100}%`, left: `${-(sprite.index % sprite.columns) * 100}%`, top: `${-Math.floor(sprite.index / sprite.columns) * 100}%` });
  useEffect(() => {
    const target = viewport.current;
    if (!target) return;
    const resize = () => {
      // Measure layout pixels, independent of the foreground card's entrance transform.
      const { clientWidth: width, clientHeight: height } = target;
      const tileHeight = Math.max(height, width / (256 / 360)), tileWidth = tileHeight * 256 / 360;
      setCrop({ width: tileWidth * sprite.columns, height: tileHeight * sprite.rows, left: (width - tileWidth) / 2 - (sprite.index % sprite.columns) * tileWidth, top: (height - tileHeight) / 2 - Math.floor(sprite.index / sprite.columns) * tileHeight });
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(target);
    return () => observer.disconnect();
  }, [sprite.columns, sprite.rows, sprite.index]);
  const togglePlayback = () => {
    const player = video.current;
    if (!player) return;
    if (!player.paused) player.pause();
    else void player.play().catch(() => setError('Tap play to start the reel.'));
  };
  return <div ref={viewport} className="absolute inset-0 overflow-hidden bg-[#F5F8FC]">
    {poster && <img src={poster} alt="" className="absolute max-w-none" style={crop}/>}
    <video ref={video} src={src} className={`absolute max-w-none transition-opacity ${ready ? 'opacity-100' : 'opacity-0'}`} style={crop}
      autoPlay loop muted={muted} playsInline preload="metadata" onLoadedData={() => setReady(true)}
      onPlay={() => { setPaused(false); setError(''); }} onPause={() => setPaused(true)} onError={() => setError('This reel could not load. Please try another reel.')}/>
    <div className="absolute top-4 left-1/2 z-20 flex -translate-x-1/2 gap-2">
      <button type="button" onClick={togglePlayback} aria-label={paused ? 'Play reel' : 'Pause reel'} className="grid h-9 w-9 place-items-center rounded-full bg-[#F5F8FC] text-[#EAF3FF]">{paused ? <Play size={16}/> : <Pause size={16}/>}</button>
      {!silent && <button type="button" onClick={() => setMuted(value => !value)} aria-label={muted ? 'Unmute reel' : 'Mute reel'} className="grid h-9 w-9 place-items-center rounded-full bg-[#F5F8FC] text-[#EAF3FF]">{muted ? <VolumeX size={16}/> : <Volume2 size={16}/>}</button>}
    </div>
    {error && <p role="status" className="absolute left-5 right-5 top-20 z-20 rounded-xl bg-[#F5F8FC] p-3 text-xs text-[#EAF3FF]">{error}</p>}
  </div>;
}
