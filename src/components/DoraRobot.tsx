'use client';

import { useEffect, useState } from 'react';
import { useReducedMotion } from './home/hooks';

/** What the robot does behind and on top of the Ask Dora button, and for how long. */
const STEPS = [
  ['hide-left', 1500], ['peek-left', 2400], ['hide-left', 600], ['hide-right', 300], ['peek-right', 2200],
  ['up-right', 900], ['walk-left', 3000], ['wave-left', 2600], ['walk-right', 3000], ['wave-right', 2600], ['hide-right', 900], ['peek-right', 6000],
] as const;

/** One 3D animation, played from a strip of 24 rendered frames. The artwork is in public/images/dora. */
function Dora3D({ play }: { play: 'idle' | 'wave' | 'walk' | 'sitwave' | 'sitthink' | 'sittalk' }) {
  return <span className="dora-robot"><span className="dora-film" data-play={play} /></span>;
}

/** Fetches the strips once the page has settled, so changing from one movement to the next never blinks and the page itself comes first. */
function usePreload(...names: string[]) {
  const list = names.join();
  useEffect(() => {
    let images: HTMLImageElement[] = [];
    const timer = setTimeout(() => { images = list.split(',').map((name) => Object.assign(new Image(), { src: `/images/dora/${name}.webp` })); }, 4000);
    return () => { clearTimeout(timer); images.forEach((image) => { image.src = ''; }); };
  }, [list]);
}

/** The faint picture of Dora behind the chat. */
export function DoraBackdrop() {
  return <span className="dora-backdrop" aria-hidden="true" />;
}

/** Dora sitting on the message box: waves hello, thinks, talks, then slips behind it so results stay readable. */
export function DoraSeat({ mood }: { mood: 'wave' | 'think' | 'talk' | 'away' }) {
  usePreload('sitthink', 'sittalk');
  return (
    <span className="dora-seat" data-pose={mood} aria-hidden="true">
      <span className="dora-thought"><i /><i /><i /></span>
      <Dora3D play={mood === 'think' ? 'sitthink' : mood === 'talk' ? 'sittalk' : 'sitwave'} />
    </span>
  );
}

/** Needora's robot, with the location pin in the round light on its chest. */
export default function DoraRobot() {
  const still = useReducedMotion();
  usePreload('idle', 'walk', 'wave');
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (still) return;
    // Waits while the page is in the background.
    const next = () => setStep((now) => (document.hidden ? now : (now + 1) % STEPS.length));
    const timer = setInterval(next, STEPS[step][1]);
    return () => clearInterval(timer);
  }, [step, still]);
  const [away, setAway] = useState(false);
  useEffect(() => {
    const check = () => setAway(window.scrollY > 160);
    check();
    window.addEventListener('scroll', check, { passive: true });
    return () => window.removeEventListener('scroll', check);
  }, []);
  const [pose, side] = (still ? 'wave-right' : STEPS[step][0]).split('-');
  return (
    <span className="dora-stage" data-pose={pose} data-side={side} data-still={still || undefined} data-away={away || undefined} aria-hidden="true">
      <span className="dora-track">
        <Dora3D play={pose === 'walk' ? 'walk' : pose === 'wave' ? 'wave' : 'idle'} />
      </span>
    </span>
  );
}
