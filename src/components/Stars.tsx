import { Star } from 'lucide-react';

/** The average, the stars filled to it and how many people gave it, from real reviews only. */
export default function Stars({ rating, count = 0 }: { rating: number; count?: number }) {
  if (!(rating > 0)) {
    return (
      <span className="flex flex-wrap items-center gap-2 text-sm text-[#546C68]">
        <span className="rounded-md bg-[#E3F1EC] px-2 py-0.5 font-semibold text-[#095A54]">New</span>
        No reviews yet
      </span>
    );
  }
  const row = (filled: boolean) => [1, 2, 3, 4, 5].map((n) => <Star key={n} strokeWidth={1.5} className={`h-[19px] w-[19px] shrink-0 ${filled ? 'fill-[#0B7268] text-[#0B7268]' : 'text-[#0B7268]'}`} aria-hidden="true" />);
  return (
    <span className="flex items-center gap-1.5 text-[15px]">
      <strong className="text-[#0C2422]" aria-hidden="true">{rating.toFixed(1)}</strong>
      <span className="relative inline-flex" role="img" aria-label={`${rating.toFixed(1)} out of 5 stars`}>
        <span className="flex">{row(false)}</span>
        <span className="absolute inset-y-0 left-0 flex overflow-hidden" style={{ width: `${(rating / 5) * 100}%` }}>{row(true)}</span>
      </span>
      {count > 0 && <span className="text-[#546C68]">({count.toLocaleString('en-IN')})<span className="sr-only"> reviews</span></span>}
    </span>
  );
}
