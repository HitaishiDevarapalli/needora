import { Award } from 'lucide-react';

/** Given by the Needora admin to chosen shops and service providers. */
export default function GoldBadge({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-gradient-to-b from-[#FBE08A] to-[#E3AE2B] px-2.5 py-1 align-middle text-[13px] font-bold leading-none tracking-normal text-[#4A3200] ${className}`}>
      <Award size={14} strokeWidth={2.4} aria-hidden="true" /> Gold
    </span>
  );
}
