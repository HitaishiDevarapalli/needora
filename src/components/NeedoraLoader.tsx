import styles from './NeedoraLoader.module.css';

/** Shown while something slow loads. It waits a moment before appearing, so quick pages never flash it. */
export default function NeedoraLoader({ text }: { text?: string }) {
  return (
    <div role="status" className={styles.loader}>
      <span aria-hidden="true" className={styles.name}>
        <span className={styles.left}>Need</span>
        <svg viewBox="0 0 36 42" className={styles.pin}>
          <path fill="#0B7268" d="M18 2C9.7 2 3 8.7 3 17c0 9.8 11.4 18.6 14.15 20.6.51.37 1.19.37 1.7 0C21.6 35.6 33 26.8 33 17 33 8.7 26.3 2 18 2Z" />
          <circle cx="18" cy="16.5" r="6.5" fill="#fff" />
        </svg>
        <span className={styles.right}>ra</span>
      </span>
      <svg viewBox="0 0 190 16" aria-hidden="true" className={styles.path}>
        <path d="M6 8H184" stroke="#DAE5E1" strokeWidth="3" strokeLinecap="round" />
        <path d="M6 8H184" pathLength={100} stroke="#0B7268" strokeWidth="3" strokeLinecap="round" className={styles.route} />
        <circle cx="6" cy="8" r="5" fill="#0B7268" />
        <circle cx="184" cy="8" r="5" fill="#fff" stroke="#9FBDB5" strokeWidth="2.5" />
        <circle cx="6" cy="8" r="6" fill="#0B7268" stroke="#fff" strokeWidth="2" className={styles.traveller} />
      </svg>
      {text ? <p className={styles.text}>{text}</p> : <span className="sr-only">Loading</span>}
    </div>
  );
}
