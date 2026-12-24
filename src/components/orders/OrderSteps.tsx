import { Check } from 'lucide-react';

const STEPS = [
  { status: 'placed', label: 'New' },
  { status: 'confirmed', label: 'Accepted' },
  { status: 'packed', label: 'Packed' },
  { status: 'out_for_delivery', label: 'Out for delivery' },
  { status: 'delivered', label: 'Delivered' },
];

/** Where an order is now. Takes the status as the database stores it. */
export default function OrderSteps({ status, pickup = false }: { status: string; pickup?: boolean }) {
  if (status === 'cancelled') {
    return <p className="text-sm font-semibold text-[#B42318]">This order was cancelled.</p>;
  }
  const current = STEPS.findIndex((step) => step.status === (status === 'shipped' ? 'out_for_delivery' : status));
  return (
    <ol className="flex items-start" aria-label="Order progress">
      {STEPS.map((step, index) => {
        const done = index < current || status === 'delivered';
        const now = index === current && status !== 'delivered';
        return (
          <li key={step.status} aria-current={now ? 'step' : undefined} className="relative flex min-w-0 flex-1 flex-col items-center gap-1.5 text-center">
            {index > 0 && (
              <span aria-hidden className={`absolute right-1/2 top-[11px] h-0.5 w-full ${index <= current ? 'bg-[#0B7268]' : 'bg-[#DAE5E1]'}`} />
            )}
            <span
              aria-hidden
              className={`relative z-10 grid h-6 w-6 place-items-center rounded-full border-2 ${
                done ? 'border-[#0B7268] bg-[#0B7268] text-white' : now ? 'border-[#0B7268] bg-white' : 'border-[#BFD0CB] bg-white'
              }`}
            >
              {done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : now ? <span className="h-2 w-2 rounded-full bg-[#0B7268]" /> : null}
            </span>
            <span className={`px-0.5 text-xs leading-tight sm:text-sm ${now || (done && status === 'delivered' && index === current) ? 'font-bold text-[#0A3B39]' : 'text-[#546C68]'}`}>
              {pickup && step.status === 'out_for_delivery' ? 'Ready to collect' : pickup && step.status === 'delivered' ? 'Collected' : step.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
