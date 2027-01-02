import { Award, Gem } from 'lucide-react';

export type BadgeLevel = 'silver' | 'gold' | 'diamond';
const LOOK: Record<BadgeLevel, [string, string]> = {
  silver: ['Silver', 'from-[#F4F6F7] to-[#BCC7CC] text-[#26363B]'],
  gold: ['Gold', 'from-[#FBE08A] to-[#E3AE2B] text-[#4A3200]'],
  diamond: ['Diamond', 'from-[#E4FBFF] to-[#8FD8E6] text-[#06343D]'],
};

/** For businesses the Needora admin chose, and for those that pay for gold. Anything but silver or diamond is gold. */
export default function GoldBadge({ className = '', level }: { className?: string; level?: unknown }) {
  const [name, look] = LOOK[level === 'silver' || level === 'diamond' ? level : 'gold'];
  const Icon = name === 'Diamond' ? Gem : Award;
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-gradient-to-b ${look} px-2.5 py-1 align-middle text-[13px] font-bold leading-none tracking-normal ${className}`}>
      <Icon size={14} strokeWidth={2.4} aria-hidden="true" /> {name}
    </span>
  );
}
