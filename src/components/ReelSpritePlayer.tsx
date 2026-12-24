'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Pause, Play, Volume2, VolumeX } from 'lucide-react';
import type { NeedoraReelSprite } from '@/data/needoraReels';

interface ReelSpritePlayerProps {
  src: string;
  poster?: string;
  sprite: NeedoraReelSprite;
  silent?: boolean;
}

export default function ReelSpritePlayer({
  src,
  poster,
  sprite,
  silent = false,
}: ReelSpritePlayerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [status, setStatus] = useState('');
  const [mediaStyle, setMediaStyle] = useState<CSSProperties>({
    width: `${100 * sprite.columns}%`,
    height: `${100 * sprite.rows}%`,
    left: `${-(100 * (sprite.index % sprite.columns))}%`,
    top: `${-(100 * Math.floor(sprite.index / sprite.columns))}%`,
  });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateLayout = () => {
      const { clientWidth, clientHeight } = el;
      const cellHeight = Math.max(clientHeight, clientWidth / (256 / 360));
      const cellWidth = (256 * cellHeight) / 360;
      setMediaStyle({
        width: cellWidth * sprite.columns,
        height: cellHeight * sprite.rows,
        left: (clientWidth - cellWidth) / 2 - (sprite.index % sprite.columns) * cellWidth,
        top: (clientHeight - cellHeight) / 2 - Math.floor(sprite.index / sprite.columns) * cellHeight,
      });
    };
    updateLayout();
    const observer = new ResizeObserver(updateLayout);
    observer.observe(el);
    return () => observer.disconnect();
  }, [sprite.columns, sprite.rows, sprite.index]);

  return (
    <div ref={containerRef} className="absolute inset-0 overflow-hidden bg-[#062B2A]">
      {poster && (
        <img
          src={poster}
          alt=""
          className="absolute max-w-none"
          style={mediaStyle}
        />
      )}
      <video
        ref={videoRef}
        src={src}
        className={`absolute max-w-none transition-opacity ${loaded ? 'opacity-100' : 'opacity-0'}`}
        style={mediaStyle}
        autoPlay
        loop
        muted={muted}
        playsInline
        preload="metadata"
        onLoadedData={() => setLoaded(true)}
        onPlay={() => {
          setPaused(false);
          setStatus('');
        }}
        onPause={() => setPaused(true)}
        onError={() => setStatus('This reel could not load. Please try another reel.')}
      />
      <div className="absolute top-4 left-1/2 z-20 flex -translate-x-1/2 gap-2">
        <button
          type="button"
          onClick={() => {
            const vid = videoRef.current;
            if (!vid) return;
            if (vid.paused) {
              vid.play().catch(() => setStatus('Tap play to start the reel.'));
            } else {
              vid.pause();
            }
          }}
          aria-label={paused ? 'Play reel' : 'Pause reel'}
          className="grid h-9 w-9 place-items-center rounded-full border border-white/15 bg-[#062B2A]/80 text-[#F5F8F6] backdrop-blur-md transition-colors hover:bg-[#0B7268]"
        >
          {paused ? <Play size={16} /> : <Pause size={16} />}
        </button>
        {!silent && (
          <button
            type="button"
            onClick={() => setMuted((prev) => !prev)}
            aria-label={muted ? 'Unmute reel' : 'Mute reel'}
            className="grid h-9 w-9 place-items-center rounded-full border border-white/15 bg-[#062B2A]/80 text-[#F5F8F6] backdrop-blur-md transition-colors hover:bg-[#0B7268]"
          >
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
        )}
      </div>
      {status && (
        <p
          role="status"
          className="absolute left-5 right-5 top-20 z-20 rounded-xl border border-white/15 bg-[#062B2A]/85 p-3 text-xs text-[#F5F8F6] backdrop-blur-md"
        >
          {status}
        </p>
      )}
    </div>
  );
}
