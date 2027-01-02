import { Star } from 'lucide-react';

/** Five stars filled to the average, from real reviews only. */
export default function Stars({ rating, count = 0 }: { rating: number; count?: number }) {
  const row = (filled: boolean) => [1, 2, 3, 4, 5].map((n) => <Star key={n} className={`h-4 w-4 shrink-0 ${filled ? 'fill-[#0B7268] text-[#0B7268]' : 'text-[#B4C7C1]'}`} aria-hidden="true" />);
  return (
    <span className="flex items-center gap-2 text-sm text-[#546C68]">
      <span className="relative inline-flex" role="img" aria-label={rating > 0 ? `${rating.toFixed(1)} out of 5 stars` : 'No reviews yet'}>
        <span className="flex">{row(false)}</span>
        {rating > 0 && <span className="absolute inset-y-0 left-0 flex overflow-hidden" style={{ width: `${(rating / 5) * 100}%` }}>{row(true)}</span>}
      </span>
      {rating > 0 ? <span><strong className="text-[#0C2422]">{rating.toFixed(1)}</strong>{count > 0 && ` (${count})`}</span> : 'No reviews yet'}
    </span>
  );
}
