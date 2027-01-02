import styles from './Stories.module.css';

/** A bright turning ring, cut into one piece for each story. It turns grey once all of them have been watched. */
export default function StoryRing({ count, seen }: { count: number; seen: boolean }) {
  const gap = count > 1 ? 9 : 0, piece = 360 / count;
  return <i aria-hidden="true" className={styles.ring} data-seen={seen || undefined} style={{ '--cut': `repeating-conic-gradient(#000 0 ${piece - gap}deg, transparent 0 ${piece}deg)` } as React.CSSProperties} />;
}
