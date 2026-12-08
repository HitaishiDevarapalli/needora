'use client';

import React from 'react';
import Interactive3DCard from '@/components/ui/Interactive3DCard';

interface Dashboard3DBannerProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  badgeText?: string;
  rightSlot?: React.ReactNode;
  icon?: React.ReactNode;
}

/**
 * Shared 3D tactile portal banner across Customer, Retailer, Service Partner, and Admin dashboards.
 */
export default function Dashboard3DBanner({
  eyebrow,
  title,
  subtitle,
  badgeText,
  rightSlot,
  icon,
}: Dashboard3DBannerProps) {
  return (
    <Interactive3DCard intensity={3} className="rounded-3xl">
      <div
        className="relative overflow-hidden rounded-3xl border border-[#C49A55]/40 p-5 sm:p-7 text-[#FFF9F0]"
        style={{
          background: 'linear-gradient(135deg, #244B38 0%, #1d3c2c 58%, #292D29 100%)',
          boxShadow:
            '0 22px 42px -18px rgba(36,75,56,0.52), 0 6px 0 -1px #173225, inset 0 1px 0 rgba(255,249,240,0.22)',
        }}
      >
        {/* Decorative floating 3D geometric orbs */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-12 h-44 w-44 rounded-full opacity-25"
          style={{
            background: 'radial-gradient(circle at 30% 30%, #C49A55, transparent 70%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-24 -bottom-16 h-36 w-36 rounded-full opacity-20"
          style={{
            background: 'radial-gradient(circle at 40% 40%, #DDE8DC, transparent 72%)',
          }}
        />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            {icon && (
              <div
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-[#292D29]"
                style={{
                  background: 'linear-gradient(145deg, #DDE8DC 0%, #C49A55 100%)',
                  boxShadow: '0 6px 14px -4px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.75)',
                }}
              >
                {icon}
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#DDE8DC]">
                  <span className="h-2 w-2 rounded-full bg-[#C49A55] shadow-[0_0_8px_#C49A55]" />
                  {eyebrow}
                </span>
                {badgeText && (
                  <span className="rounded-full border border-[#C49A55]/50 bg-[#FFF9F0]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FFF9F0]">
                    {badgeText}
                  </span>
                )}
              </div>
              <h1 className="font-display text-xl sm:text-2xl font-bold text-[#FFF9F0] mt-1 tracking-tight">
                {title}
              </h1>
              <p className="text-xs sm:text-sm text-[#DDE8DC]/90 mt-1 max-w-2xl">
                {subtitle}
              </p>
            </div>
          </div>

          {rightSlot && <div className="flex flex-wrap items-center gap-2 shrink-0">{rightSlot}</div>}
        </div>
      </div>
    </Interactive3DCard>
  );
}
