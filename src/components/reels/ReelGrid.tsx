import { Heart, Play } from 'lucide-react';
import type { StoredVideo } from '@/lib/storage';
import ClipCover from './ClipCover';
import { isClip } from './reels';
import styles from './ReelGrid.module.css';

/** Tall covers side by side. `tight` is the Instagram profile grid; otherwise the title sits below, as on YouTube. */
export default function ReelGrid({ reels, tight = false, onOpen }: { reels: StoredVideo[]; tight?: boolean; onOpen: (id: string) => void }) {
  return (
    <ul className={`${styles.grid} ${tight ? styles.tight : ''}`}>
      {reels.map((reel) => (
        <li key={reel.id}>
          <button type="button" onClick={() => onOpen(reel.id)} aria-label={`Watch ${reel.title}`}>
            <span className={styles.cover}>
              {reel.thumbnailUrl || !isClip(reel.videoUrl)
                ? <img loading="lazy" decoding="async" src={reel.thumbnailUrl || reel.videoUrl} alt="" />
                : <><i>{reel.merchantName || reel.title}</i><ClipCover src={reel.videoUrl!} /></>}
              <span className={styles.meta}>
                {isClip(reel.videoUrl) && <Play size={17} fill="currentColor" aria-hidden="true" />}
                {reel.likes?.length > 0 && <><Heart size={16} fill="currentColor" aria-hidden="true" /> {reel.likes.length}</>}
              </span>
            </span>
            {!tight && <><strong>{reel.title}</strong><small>{reel.merchantName}</small></>}
          </button>
        </li>
      ))}
    </ul>
  );
}
