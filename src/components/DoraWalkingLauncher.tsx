'use client';

import React from 'react';
import styles from './DoraWalkingLauncher.module.css';

export default function DoraWalkingLauncher({ onOpen }: { onOpen: () => void }) {
  return (
    <div className={styles.wrapper}>
      {/* Hovering Dora Robot peeking, waving, and hiding behind the Ask Dora button */}
      <div className={styles.stage} aria-hidden="true">
        <div className={styles.fallbackWalker}>
          <div className={styles.fallbackBot}>
            <svg
          viewBox="0 0 120 138"
          className={styles.fallbackSvg}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <radialGradient id="doraBody" cx="35%" cy="22%" r="75%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="55%" stopColor="#FDFBF7" />
              <stop offset="100%" stopColor="#E6D5B8" />
            </radialGradient>
            <linearGradient id="doraAmber" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F4D9A0" />
              <stop offset="55%" stopColor="#C8792C" />
              <stop offset="100%" stopColor="#8F4F14" />
            </linearGradient>
            <linearGradient id="doraMocha" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#6F563E" />
              <stop offset="100%" stopColor="#3B2B1D" />
            </linearGradient>
            <linearGradient id="doraFireOuter" x1="50%" y1="0%" x2="50%" y2="100%">
              <stop offset="0%" stopColor="#F4D9A0" />
              <stop offset="55%" stopColor="#C8792C" />
              <stop offset="100%" stopColor="#8F3F12" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="doraFireInner" x1="50%" y1="0%" x2="50%" y2="100%">
              <stop offset="0%" stopColor="#FFFDF5" />
              <stop offset="60%" stopColor="#F4D9A0" />
              <stop offset="100%" stopColor="#C8792C" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Cute Little Thruster Fire Below Hovering Pod */}
          <g>
            <ellipse cx="60" cy="112" rx="14" ry="4" fill="#F4D9A0" fillOpacity="0.4" />
            <path
              d="M 50 102 Q 52 124 60 133 Q 68 124 70 102 Z"
              fill="url(#doraFireOuter)"
              className={styles.fallbackFlameOuter}
            />
            <path
              d="M 54.5 102 Q 56 118 60 124 Q 64 118 65.5 102 Z"
              fill="url(#doraFireInner)"
              className={styles.fallbackFlameInner}
            />
            <circle cx="52" cy="123" r="1.4" fill="#F4D9A0" fillOpacity="0.8" />
            <circle cx="68" cy="121" r="1.2" fill="#C8792C" fillOpacity="0.85" />
          </g>

          {/* Left Arm */}
          <g>
            <ellipse
              cx="30"
              cy="81"
              rx="7.5"
              ry="14"
              transform="rotate(24 30 81)"
              fill="url(#doraBody)"
              stroke="#584632"
              strokeOpacity="0.22"
              strokeWidth="1.2"
            />
          </g>

          {/* Right Waving Arm */}
          <g className={styles.fallbackWaveGroup}>
            <ellipse
              cx="90"
              cy="66"
              rx="7.5"
              ry="14.5"
              transform="rotate(42 90 66)"
              fill="url(#doraBody)"
              stroke="#584632"
              strokeOpacity="0.22"
              strokeWidth="1.2"
            />
          </g>

          {/* Tapered Rounded Hovering Pod Body */}
          <path
            d="M 35 66 C 35 88, 46 105, 60 105 C 74 105, 85 88, 85 66 Z"
            fill="url(#doraBody)"
            stroke="#584632"
            strokeOpacity="0.2"
            strokeWidth="1.4"
          />
          {/* Cute Chest Shield (Burnt Amber + Champagne Gold) */}
          <path
            d="M 48 73 Q 60 71 72 73 Q 73 88 60 94 Q 47 88 48 73 Z"
            fill="url(#doraAmber)"
            stroke="#584632"
            strokeOpacity="0.28"
            strokeWidth="1.2"
          />

          {/* Headset Ear-Cups & Tall Sleek Antenna Fins */}
          <path
            d="M 22 21 L 28 19 L 30 39 L 21 39 Z"
            fill="url(#doraAmber)"
            stroke="#584632"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M 98 21 L 92 19 L 90 39 L 99 39 Z"
            fill="url(#doraAmber)"
            stroke="#584632"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <rect
            x="18"
            y="34"
            width="10"
            height="18"
            rx="5"
            fill="url(#doraBody)"
            stroke="#584632"
            strokeOpacity="0.3"
            strokeWidth="1.4"
          />
          <circle cx="22" cy="43" r="2.2" fill="#584632" />
          <rect
            x="92"
            y="34"
            width="10"
            height="18"
            rx="5"
            fill="url(#doraBody)"
            stroke="#584632"
            strokeOpacity="0.3"
            strokeWidth="1.4"
          />
          <circle cx="98" cy="43" r="2.2" fill="#584632" />

          {/* Top Rounded Crown Cap */}
          <rect
            x="47"
            y="9"
            width="26"
            height="10"
            rx="5"
            fill="#F4D9A0"
            stroke="#584632"
            strokeOpacity="0.35"
            strokeWidth="1.2"
          />

          {/* Rounded Robot Head */}
          <rect
            x="24"
            y="15"
            width="72"
            height="53"
            rx="26.5"
            fill="url(#doraBody)"
            stroke="#584632"
            strokeOpacity="0.25"
            strokeWidth="1.5"
          />

          {/* Deep Mocha Visor */}
          <rect
            x="32"
            y="24"
            width="56"
            height="34"
            rx="17"
            fill="url(#doraMocha)"
            stroke="#F4D9A0"
            strokeOpacity="0.7"
            strokeWidth="1.4"
          />

          {/* Happy Curved Glowing Eyes (^ ^) in Champagne Gold */}
          <g className={styles.fallbackEyes}>
            <path
              d="M 41.5 41 Q 47 34 52.5 41"
              stroke="#F4D9A0"
              strokeWidth="3.8"
              strokeLinecap="round"
            />
            <path
              d="M 67.5 41 Q 73 34 78.5 41"
              stroke="#F4D9A0"
              strokeWidth="3.8"
              strokeLinecap="round"
            />
          </g>
        </svg>
          </div>
        </div>
      </div>

      {/* Clean Mocha Brown "Ask Dora" Button (No second icon, larger bold font) */}
      <button
        type="button"
        onClick={onOpen}
        aria-label="Ask Dora AI"
        className={styles.pill}
      >
        <span>Ask Dora</span>
      </button>
    </div>
  );
}
