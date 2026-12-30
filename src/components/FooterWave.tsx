import styles from './Footer.module.css';

type Curve = number[];
/** Thin lines that flow from one curve to another, like a folded net. */
const net = (from: Curve, to: Curve, count: number) => Array.from({ length: count }, (_, line) => {
  const p = from.map((value, index) => Math.round((value + ((to[index] - value) * line) / (count - 1)) * 10) / 10);
  return `M${p[0]} ${p[1]}C${p.slice(2, 8).join(' ')}S${p.slice(8).join(' ')}`;
}).join('');

const LEFT = net([-20, 60, 120, 130, 240, 236, 420, 262, 640, 292, 800, 200], [-20, 226, 90, 256, 200, 262, 330, 256, 560, 246, 760, 180], 9);
const RIBBON = net([240, 268, 420, 190, 520, 74, 760, 62, 1130, 172, 1460, 292], [430, 262, 600, 226, 700, 128, 860, 96, 1190, 286, 1460, 176], 20);
/** The top edges of the light band and of the green hill below it. */
const BAND = 'M0 232C260 288 560 232 830 138S1250 8 1440 134';
const HILL = 'M0 238C260 300 580 262 860 172S1260 62 1440 170';
const HILL_BACK = 'C1260 62 1140 82 860 172C580 262 260 300 0 238Z';

/** Fine lines flowing over a hill. The hill itself is left open, so the footer's green and its liquid show through. */
export default function FooterWave() {
  return (
    <svg className={styles.wave} viewBox="0 0 1440 320" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <clipPath id="footer-hill"><path d={`${HILL}V322H0Z`} /></clipPath>
        <clipPath id="footer-sky"><path d={`${BAND}V-2H0Z`} /></clipPath>
      </defs>
      <path fill="#fff" d={`${BAND}V-2H0Z`} />
      <path className={styles.lines} d={LEFT + RIBBON} clipPath="url(#footer-sky)" />
      <path fill="#8CC5B8" stroke="#8CC5B8" d={`${BAND}V170${HILL_BACK}`} />
      <path className={styles.inside} d={LEFT + RIBBON} clipPath="url(#footer-hill)" />
    </svg>
  );
}
