'use client';

import React from 'react';
import { useRouter } from 'next/navigation';

export type NeedoraLogoVariant =
  | 'horizontal'
  | 'compact'
  | 'symbol'
  | 'favicon'
  | 'mobile-icon'
  | 'dark'
  | 'light'
  | 'white'
  | 'monochrome'
  | 'loading'
  | 'partner';

interface NeedoraLogoProps {
  variant?: NeedoraLogoVariant;
  size?: 'sm' | 'md' | 'lg';
  partnerLabel?: string;
  className?: string;
  dark?: boolean;
  /** Clicking the location pin symbol opens Needora's interactive Google Map (/locations). Defaults to true. */
  mapClickEnabled?: boolean;
}

/** Needora’s green location pin integrated seamlessly into the letter O */
function NeedoraPinMark({
  pinColor = 'var(--nd-royal)',
  holeColor = 'var(--nd-ink)',
  className = 'w-7 h-7',
  animate = false,
}: {
  pinColor?: string;
  holeColor?: string;
  className?: string;
  animate?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 36 42"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`needora-pin ${className} ${animate ? 'needora-pin-loading' : ''}`}
      aria-hidden="true"
    >
      <ellipse
        className="needora-pin-shadow"
        cx="18"
        cy="39.5"
        rx="9"
        ry="2.2"
        fill="#062B2A"
        fillOpacity="0.22"
      />
      <g className="needora-pin-body">
        <path
          d="M18 2C9.71573 2 3 8.71573 3 17C3 26.8 14.4 35.6 17.15 37.6C17.66 37.97 18.34 37.97 18.85 37.6C21.6 35.6 33 26.8 33 17C33 8.71573 26.2843 2 18 2Z"
          fill={pinColor}
        />
        <circle cx="18" cy="16.5" r="6.5" fill={holeColor} />
      </g>
    </svg>
  );
}

export default function NeedoraLogo({
  variant = 'horizontal',
  size = 'md',
  partnerLabel = 'PARTNER',
  className = '',
  dark = false,
  mapClickEnabled = false,
}: NeedoraLogoProps) {
  const router = useRouter();
  const isDarkSurface = dark || variant === 'dark' || variant === 'white';
  const isMonochrome = variant === 'monochrome';

  const textColor = isMonochrome
    ? 'var(--nd-ink)'
    : isDarkSurface
      ? '#FFFFFF'
      : 'var(--nd-ink)';

  const pinColor = isMonochrome ? 'var(--nd-ink)' : isDarkSurface ? '#45A493' : '#0B7268';
  const holeColor = isDarkSurface ? 'var(--nd-midnight)' : '#FFFFFF';

  const sizeScale =
    size === 'sm'
      ? { text: 'text-xl', pin: 'w-5 h-6', badge: 'h-8 w-8 rounded-xl' }
      : size === 'lg'
        ? { text: 'text-3xl', pin: 'w-7 h-8', badge: 'h-12 w-12 rounded-2xl' }
        : { text: 'text-2xl', pin: 'w-6 h-7', badge: 'h-10 w-10 rounded-xl' };

  const openGoogleMap = (e: React.MouseEvent | React.KeyboardEvent) => {
    if (!mapClickEnabled) return;
    e.preventDefault();
    e.stopPropagation();
    router.push('/locations');
  };

  const handlePinKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      openGoogleMap(e);
    }
  };

  const interactivePinProps = mapClickEnabled
    ? {
        role: 'button' as const,
        tabIndex: 0,
        title: 'Open Needora Google Map',
        'aria-label': 'Open Needora Google Map',
        onClick: openGoogleMap,
        onKeyDown: handlePinKeyDown,
      }
    : {};

  if (variant === 'symbol') {
    return (
      <span
        {...interactivePinProps}
        className={`inline-flex items-center justify-center select-none ${
          mapClickEnabled ? 'cursor-pointer transition-transform duration-200 hover:scale-110' : ''
        } ${className}`}
      >
        <NeedoraPinMark pinColor={pinColor} holeColor={holeColor} className={sizeScale.pin} />
      </span>
    );
  }

  if (variant === 'favicon' || variant === 'mobile-icon') {
    return (
      <span
        {...interactivePinProps}
        className={`inline-flex items-center justify-center bg-royal border border-royal shadow-sm select-none ${
          mapClickEnabled ? 'cursor-pointer transition-transform duration-200 hover:scale-105' : ''
        } ${sizeScale.badge} ${className}`}
      >
        <NeedoraPinMark pinColor="#FFFFFF" holeColor="var(--nd-midnight)" className="w-[62%] h-[68%]" />
      </span>
    );
  }

  if (variant === 'compact') {
    return (
      <span className={`inline-flex items-center gap-1.5 font-display font-extrabold tracking-tight select-none ${sizeScale.text} ${className}`}>
        <span
          {...interactivePinProps}
          className={`inline-flex items-center justify-center ${
            mapClickEnabled ? 'cursor-pointer transition-transform duration-200 hover:scale-110' : ''
          }`}
        >
          <NeedoraPinMark pinColor={pinColor} holeColor={holeColor} className={sizeScale.pin} />
        </span>
        <span style={{ color: textColor }}>Needora</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center select-none font-display font-extrabold tracking-[-0.03em] leading-none ${sizeScale.text} ${className}`}
      aria-label="Needora"
    >
      <span style={{ color: textColor }}>Need</span>
      <span
        {...interactivePinProps}
        className={`inline-flex items-center justify-center mx-[0.5px] translate-y-[2px] rounded-full ${
          mapClickEnabled
            ? 'cursor-pointer transition-transform duration-200 hover:scale-110 focus-visible:outline-2 focus-visible:outline-[var(--nd-royal)]'
            : ''
        }`}
      >
        <NeedoraPinMark
          pinColor={pinColor}
          holeColor={holeColor}
          className={sizeScale.pin}
          animate={variant === 'loading'}
        />
      </span>
      <span style={{ color: textColor }}>ra</span>

      {variant === 'partner' && (
        <span className="ml-2 rounded-md bg-[#E3F1EC] border border-[#0B7268]/35 px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#0C2422]">
          {partnerLabel}
        </span>
      )}
    </span>
  );
}
