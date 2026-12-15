'use client';

import React from 'react';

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
}

/** Custom Needora Location Pin integrated seamlessly into the letter O */
function NeedoraPinMark({
  pinColor = '#5ee8a0',
  holeColor = '#041a12',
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
      <ellipse className="needora-pin-shadow" cx="18" cy="39.5" rx="9" ry="2.2" fill="#041a12" fillOpacity="0.24" />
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
}: NeedoraLogoProps) {
  const isDarkSurface = dark || variant === 'dark' || variant === 'white';
  const isMonochrome = variant === 'monochrome';

  const textColor = isMonochrome
    ? '#151B35'
    : isDarkSurface
      ? '#FFFFFF'
      : '#FFFFFF';

  const pinColor = isMonochrome ? '#151B35' : '#5ee8a0';
  const holeColor = isDarkSurface ? '#041a12' : '#062117';

  const sizeScale =
    size === 'sm'
      ? { text: 'text-xl', pin: 'w-5 h-6', badge: 'h-8 w-8 rounded-xl' }
      : size === 'lg'
        ? { text: 'text-3xl', pin: 'w-7 h-8', badge: 'h-12 w-12 rounded-2xl' }
        : { text: 'text-2xl', pin: 'w-6 h-7', badge: 'h-10 w-10 rounded-xl' };

  // 3, 4, 5: Standalone symbol, favicon badge, and mobile app icon
  if (variant === 'symbol') {
    return (
      <span className={`inline-flex items-center justify-center select-none ${className}`} aria-label="Needora Symbol">
        <NeedoraPinMark pinColor={pinColor} holeColor={holeColor} className={sizeScale.pin} />
      </span>
    );
  }

  if (variant === 'favicon' || variant === 'mobile-icon') {
    return (
      <span
        className={`inline-flex items-center justify-center bg-[#101A43] shadow-sm select-none ${sizeScale.badge} ${className}`}
        aria-label="Needora App Icon"
      >
        <NeedoraPinMark pinColor="#FF681E" holeColor="#101A43" className="w-[62%] h-[68%]" />
      </span>
    );
  }

  // 2: Compact logo (Symbol + "N")
  if (variant === 'compact') {
    return (
      <span className={`inline-flex items-center gap-1.5 font-display font-extrabold tracking-tight select-none ${sizeScale.text} ${className}`}>
        <NeedoraPinMark pinColor={pinColor} holeColor={holeColor} className={sizeScale.pin} />
        <span style={{ color: textColor }}>Needora</span>
      </span>
    );
  }

  // Main horizontal / dark / light / white / monochrome / loading / partner wordmark with Pin-in-O
  return (
    <span
      className={`inline-flex items-center select-none font-display font-extrabold tracking-[-0.03em] leading-none ${sizeScale.text} ${className}`}
      aria-label="Needora"
    >
      <span style={{ color: textColor }}>Need</span>
      <span className="inline-flex items-center justify-center mx-[0.5px] translate-y-[2px]">
        <NeedoraPinMark
          pinColor={pinColor}
          holeColor={holeColor}
          className={sizeScale.pin}
          animate={variant === 'loading'}
        />
      </span>
      <span style={{ color: textColor }}>ra</span>

      {variant === 'partner' && (
        <span className="ml-2 rounded-md bg-[#F0EEFF] border border-[#E8EAF0] px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#101A43]">
          {partnerLabel}
        </span>
      )}
    </span>
  );
}
