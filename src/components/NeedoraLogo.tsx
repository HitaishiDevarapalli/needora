'use client';

import React from 'react';

interface NeedoraLogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export default function NeedoraLogo({
  variant = 'light',
  size = 'md',
  className = '',
}: NeedoraLogoProps) {
  const heightClass =
    size === 'sm' ? 'h-7' : size === 'lg' ? 'h-10 sm:h-11' : 'h-8 sm:h-9';

  const src =
    variant === 'dark'
      ? '/images/needora-logo-white.png'
      : '/images/needora-logo.png';

  return (
    <img
      src={src}
      alt="Needora — Discover. Connect. Get It Done."
      className={`${heightClass} w-auto object-contain select-none ${className}`}
    />
  );
}
