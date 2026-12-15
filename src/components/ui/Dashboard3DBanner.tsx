'use client';

import React from 'react';
import Interactive3DCard from '@/components/ui/Interactive3DCard';
import Portal3DScene from '@/components/three/Portal3DScene';

interface Dashboard3DBannerProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  badgeText?: string;
  rightSlot?: React.ReactNode;
  icon?: React.ReactNode;
  accent?: 'emerald' | 'mint' | 'teal';
}

/**
 * Shared 3D WebGL portal banner across Customer, Retailer, Service Partner, and Admin dashboards.
 */
export default function Dashboard3DBanner({
  eyebrow,
  title,
  subtitle,
  badgeText,
  rightSlot,
  icon,
  accent = 'emerald',
}: Dashboard3DBannerProps) {
  return (
    <Interactive3DCard intensity={2.5} className="rounded-3xl">
      <div
        className="relative overflow-hidden rounded-3xl border border-[#c8f9dc]/28 p-5 sm:p-7 text-[#f4fcf7]"
        style={{
          background:
            'radial-gradient(circle at 82% 45%, rgba(120,237,176,0.22), transparent 52%), linear-gradient(135deg, #092b1e 0%, #051c14 60%, #04150f 100%)',
          boxShadow:
            '0 24px 48px -20px rgba(0,0,0,0.82), 0 6px 0 -1px #02110b, inset 0 1px 0 rgba(215,255,234,0.24)',
        }}
      >
        {/* Live 3D WebGL Needora Emerald Pin & Orbiting Prisms Stage */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 h-48 w-48 sm:h-56 sm:w-64 opacity-85"
        >
          <Portal3DScene accent={accent} />
        </div>

        {/* Left readability vignette */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#051c14] via-[#051c14]/75 to-transparent"
        />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4 max-w-2xl">
            {icon && (
              <div
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-[#041a12]"
                style={{
                  background: 'linear-gradient(145deg, #97f9c3 0%, #52da98 100%)',
                  boxShadow:
                    '0 6px 18px -4px rgba(120,237,176,0.45), inset 0 1px 0 rgba(255,255,255,0.75)',
                }}
              >
                {icon}
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#78edb0]">
                  <span className="h-2 w-2 rounded-full bg-[#78edb0] shadow-[0_0_8px_#78edb0]" />
                  {eyebrow}
                </span>
                {badgeText && (
                  <span className="rounded-full border border-[#78edb0]/45 bg-[#0e3828]/80 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#dff9ea]">
                    {badgeText}
                  </span>
                )}
              </div>
              <h1 className="font-display text-xl sm:text-2xl font-bold text-white mt-1.5 tracking-tight">
                {title}
              </h1>
              <p className="text-xs sm:text-sm text-[#b9f3ce]/90 mt-1 max-w-xl leading-relaxed">
                {subtitle}
              </p>
            </div>
          </div>

          {rightSlot && (
            <div className="flex flex-wrap items-center gap-2 shrink-0 relative z-20">
              {rightSlot}
            </div>
          )}
        </div>
      </div>
    </Interactive3DCard>
  );
}
