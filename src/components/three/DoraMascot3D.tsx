'use client';

import React, { useId } from 'react';

export interface DoraMascot3DProps {
  mood?: 'idle' | 'thinking' | 'speaking' | 'listening';
  compact?: boolean;
  className?: string;
}

export default function DoraMascot3D({
  mood = 'idle',
  compact = false,
  className = '',
}: DoraMascot3DProps) {
  const uid = useId().replace(/:/g, '');
  const bodyId = `doraBody-${uid}`;
  const amberId = `doraAmber-${uid}`;
  const mochaId = `doraMocha-${uid}`;
  const fireOuterId = `doraFireOuter-${uid}`;
  const fireInnerId = `doraFireInner-${uid}`;

  const isActiveMood = mood === 'speaking' || mood === 'listening' || mood === 'thinking';

  return (
    <div
      className={`relative flex items-center justify-center w-full h-full select-none ${
        compact ? 'min-h-[130px]' : 'min-h-[210px]'
      } ${className}`}
      aria-hidden="true"
    >
      <style>{`
        @keyframes doraMascotHover {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-9px) rotate(1.5deg); }
        }
        @keyframes doraMascotWave {
          0%, 100% { transform: rotate(0deg); }
          25% { transform: rotate(22deg); }
          50% { transform: rotate(-14deg); }
          75% { transform: rotate(18deg); }
        }
        @keyframes doraMascotBlink {
          0%, 88%, 100% { transform: scaleY(1); }
          93% { transform: scaleY(0.12); }
        }
        @keyframes doraMascotFlame {
          0% { transform: scaleY(0.86) scaleX(0.94); opacity: 0.88; }
          100% { transform: scaleY(1.16) scaleX(1.06); opacity: 1; }
        }
        .dora-mascot-hover {
          animation: doraMascotHover ${isActiveMood ? '2.2s' : '3.6s'} ease-in-out infinite;
        }
        .dora-mascot-wave {
          transform-origin: 84px 72px;
          animation: doraMascotWave ${isActiveMood ? '0.95s' : '1.7s'} ease-in-out infinite;
        }
        .dora-mascot-eyes {
          transform-origin: 60px 40px;
          animation: doraMascotBlink 3.8s ease-in-out infinite;
        }
        .dora-mascot-flame-outer {
          transform-origin: 60px 102px;
          animation: doraMascotFlame 0.36s ease-in-out infinite alternate;
        }
        .dora-mascot-flame-inner {
          transform-origin: 60px 102px;
          animation: doraMascotFlame 0.28s ease-in-out infinite alternate-reverse;
        }
        @media (prefers-reduced-motion: reduce) {
          .dora-mascot-hover,
          .dora-mascot-wave,
          .dora-mascot-eyes,
          .dora-mascot-flame-outer,
          .dora-mascot-flame-inner {
            animation: none !important;
          }
        }
      `}</style>

      <div className="dora-mascot-hover flex items-center justify-center w-full h-full">
        <svg
          viewBox="0 0 120 138"
          className={`${compact ? 'w-32 h-36' : 'w-44 h-48 sm:w-48 sm:h-52'} overflow-visible drop-shadow-[0_14px_22px_rgba(11, 24, 48,0.32)]`}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <radialGradient id={bodyId} cx="35%" cy="22%" r="75%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="55%" stopColor="#F5F8FC" />
              <stop offset="100%" stopColor="#B8C7E6" />
            </radialGradient>
            <linearGradient id={amberId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#EAF3FF" />
              <stop offset="55%" stopColor="#2563EB" />
              <stop offset="100%" stopColor="#143D8F" />
            </linearGradient>
            <linearGradient id={mochaId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#3E4E6F" />
              <stop offset="100%" stopColor="#1D273B" />
            </linearGradient>
            <linearGradient id={fireOuterId} x1="50%" y1="0%" x2="50%" y2="100%">
              <stop offset="0%" stopColor="#EAF3FF" />
              <stop offset="55%" stopColor="#2563EB" />
              <stop offset="100%" stopColor="#123C8F" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={fireInnerId} x1="50%" y1="0%" x2="50%" y2="100%">
              <stop offset="0%" stopColor="#F5F8FF" />
              <stop offset="60%" stopColor="#EAF3FF" />
              <stop offset="100%" stopColor="#2563EB" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Cute Little Thruster Fire Below Hovering Pod */}
          <g>
            <ellipse cx="60" cy="112" rx="14" ry="4" fill="#EAF3FF" fillOpacity="0.4" />
            <path
              d="M 50 102 Q 52 124 60 133 Q 68 124 70 102 Z"
              fill={`url(#${fireOuterId})`}
              className="dora-mascot-flame-outer"
            />
            <path
              d="M 54.5 102 Q 56 118 60 124 Q 64 118 65.5 102 Z"
              fill={`url(#${fireInnerId})`}
              className="dora-mascot-flame-inner"
            />
            <circle cx="52" cy="123" r="1.4" fill="#EAF3FF" fillOpacity="0.8" />
            <circle cx="68" cy="121" r="1.2" fill="#2563EB" fillOpacity="0.85" />
          </g>

          {/* Left Arm */}
          <g>
            <ellipse
              cx="30"
              cy="81"
              rx="7.5"
              ry="14"
              transform="rotate(24 30 81)"
              fill={`url(#${bodyId})`}
              stroke="#0B1830"
              strokeOpacity="0.22"
              strokeWidth="1.2"
            />
          </g>

          {/* Right Waving Arm */}
          <g className="dora-mascot-wave">
            <ellipse
              cx="90"
              cy="66"
              rx="7.5"
              ry="14.5"
              transform="rotate(42 90 66)"
              fill={`url(#${bodyId})`}
              stroke="#0B1830"
              strokeOpacity="0.22"
              strokeWidth="1.2"
            />
          </g>

          {/* Tapered Rounded Hovering Pod Body */}
          <path
            d="M 35 66 C 35 88, 46 105, 60 105 C 74 105, 85 88, 85 66 Z"
            fill={`url(#${bodyId})`}
            stroke="#0B1830"
            strokeOpacity="0.2"
            strokeWidth="1.4"
          />
          {/* Cute Chest Shield */}
          <path
            d="M 48 73 Q 60 71 72 73 Q 73 88 60 94 Q 47 88 48 73 Z"
            fill={`url(#${amberId})`}
            stroke="#0B1830"
            strokeOpacity="0.28"
            strokeWidth="1.2"
          />

          {/* Headset Ear-Cups & Tall Sleek Antenna Fins */}
          <path
            d="M 22 21 L 28 19 L 30 39 L 21 39 Z"
            fill={`url(#${amberId})`}
            stroke="#0B1830"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M 98 21 L 92 19 L 90 39 L 99 39 Z"
            fill={`url(#${amberId})`}
            stroke="#0B1830"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <rect
            x="18"
            y="34"
            width="10"
            height="18"
            rx="5"
            fill={`url(#${bodyId})`}
            stroke="#0B1830"
            strokeOpacity="0.3"
            strokeWidth="1.4"
          />
          <circle cx="22" cy="43" r="2.2" fill="#0B1830" />
          <rect
            x="92"
            y="34"
            width="10"
            height="18"
            rx="5"
            fill={`url(#${bodyId})`}
            stroke="#0B1830"
            strokeOpacity="0.3"
            strokeWidth="1.4"
          />
          <circle cx="98" cy="43" r="2.2" fill="#0B1830" />

          {/* Top Rounded Crown Cap */}
          <rect
            x="47"
            y="9"
            width="26"
            height="10"
            rx="5"
            fill="#EAF3FF"
            stroke="#0B1830"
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
            fill={`url(#${bodyId})`}
            stroke="#0B1830"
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
            fill={`url(#${mochaId})`}
            stroke="#EAF3FF"
            strokeOpacity="0.7"
            strokeWidth="1.4"
          />

          {/* Happy Curved Glowing Eyes (^ ^) in Champagne Gold */}
          <g className="dora-mascot-eyes">
            <path
              d="M 41.5 41 Q 47 34 52.5 41"
              stroke="#EAF3FF"
              strokeWidth="3.8"
              strokeLinecap="round"
            />
            <path
              d="M 67.5 41 Q 73 34 78.5 41"
              stroke="#EAF3FF"
              strokeWidth="3.8"
              strokeLinecap="round"
            />
          </g>
        </svg>
      </div>
    </div>
  );
}
