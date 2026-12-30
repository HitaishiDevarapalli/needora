'use client';

import { useEffect, useState } from 'react';
import { useReducedMotion } from './home/hooks';

/** What the robot does behind and on top of the Ask Dora button, and for how long. */
const STEPS = [
  ['hide-left', 1500], ['peek-left', 2400], ['hide-left', 600], ['hide-right', 300], ['peek-right', 2200],
  ['up-right', 900], ['walk-left', 3000], ['wave-left', 2600], ['walk-right', 3000], ['wave-right', 2600], ['hide-right', 900], ['peek-right', 6000],
] as const;

function RobotDrawing() {
  return (
    <svg className="dora-robot" viewBox="0 0 80 98">
      <defs>
        <linearGradient id="dora-shell" x1="0" y1="0" x2=".5" y2="1"><stop stopColor="#fff" /><stop offset="1" stopColor="#c9ddd7" /></linearGradient>
        <radialGradient id="dora-light"><stop stopColor="#d9fff4" /><stop offset="1" stopColor="#5fe0c0" /></radialGradient>
      </defs>
      <g className="dora-legs">
        <path className="dora-leg" d="M29 78h9v9q0 2 2 3v5H22v-3q0-5 7-6Z" fill="url(#dora-shell)" stroke="#0b7268" strokeWidth="1.5" />
        <path className="dora-leg" d="M51 78h-9v9q0 2-2 3v5h18v-3q0-5-7-6Z" fill="url(#dora-shell)" stroke="#0b7268" strokeWidth="1.5" />
      </g>
      <g className="dora-body">
        <rect x="22" y="54" width="36" height="29" rx="13" fill="url(#dora-shell)" stroke="#0b7268" strokeWidth="1.5" />
        <circle cx="40" cy="68" r="10" fill="url(#dora-light)" stroke="#0b7268" strokeWidth="1.5" />
        <path d="M40 75.5c-1.4-2.4-5-5-5-8.6a5 5 0 0 1 10 0c0 3.6-3.6 6.2-5 8.6Z" fill="#0b7268" /><circle cx="40" cy="67" r="1.9" fill="#fff" />
        <path d="M28 12 24 3M52 12l4-9" stroke="#0c4a45" strokeWidth="2" strokeLinecap="round" /><circle cx="24" cy="3" r="2.5" fill="#5fe0c0" /><circle cx="56" cy="3" r="2.5" fill="#5fe0c0" />
        <rect x="4" y="25" width="10" height="18" rx="5" fill="#0b7268" /><rect x="66" y="25" width="10" height="18" rx="5" fill="#0b7268" />
        <rect x="8" y="9" width="64" height="47" rx="23" fill="url(#dora-shell)" stroke="#0b7268" strokeWidth="1.5" />
        <rect x="15" y="18" width="50" height="28" rx="14" fill="#06302d" />
        <g className="dora-eyes" fill="none" stroke="#5fe0c0" strokeWidth="3.5"><circle cx="29" cy="31" r="6.5" /><circle cx="51" cy="31" r="6.5" /></g>
        <path className="dora-smile" d="M36 40q4 3 8 0" fill="none" stroke="#5fe0c0" strokeWidth="2" strokeLinecap="round" />
        <path className="dora-hmm" d="M36 41q2-2 4 0t4 0" fill="none" stroke="#5fe0c0" strokeWidth="2" strokeLinecap="round" />
        <ellipse className="dora-talk" cx="40" cy="41" rx="3.5" ry="2.5" fill="#5fe0c0" />
        {['left', 'right'].map((side) => (
          <g key={side} className={`dora-arm dora-arm-${side}`}>
            <path d={side === 'left' ? 'M25 63q-9 2-11 11' : 'M55 63q9 2 11 11'} fill="none" stroke="#0c4a45" strokeWidth="6" strokeLinecap="round" />
            <circle cx={side === 'left' ? 13 : 67} cy="77" r="5.5" fill="url(#dora-shell)" stroke="#0b7268" strokeWidth="1.5" />
          </g>
        ))}
      </g>
    </svg>
  );
}

/** The faint picture of Dora behind the chat. */
export function DoraBackdrop() {
  return <span className="dora-backdrop" aria-hidden="true"><RobotDrawing /></span>;
}

/** Dora sitting on the message box: waves hello, thinks, talks, then slips behind it so results stay readable. */
export function DoraSeat({ mood }: { mood: 'wave' | 'think' | 'talk' | 'away' }) {
  return (
    <span className="dora-seat" data-pose={mood} aria-hidden="true">
      <span className="dora-thought"><i /><i /><i /></span>
      <RobotDrawing />
    </span>
  );
}

/** Needora's robot, with the location pin in the round light on its chest. */
export default function DoraRobot() {
  const still = useReducedMotion();
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (still) return;
    // Waits while the page is in the background.
    const next = () => setStep((now) => (document.hidden ? now : (now + 1) % STEPS.length));
    const timer = setInterval(next, STEPS[step][1]);
    return () => clearInterval(timer);
  }, [step, still]);
  const [pose, side] = (still ? 'wave-right' : STEPS[step][0]).split('-');
  return (
    <span className="dora-stage" data-pose={pose} data-side={side} data-still={still || undefined} aria-hidden="true">
      <span className="dora-track">
        <RobotDrawing />
      </span>
    </span>
  );
}
