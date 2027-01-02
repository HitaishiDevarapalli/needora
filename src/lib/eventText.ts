const day = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' } as const;
const time = { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' } as const;

/** "Wed, 30 Dec 2026, 10:56 am", with the end when there is one. Always Indian time. */
export function eventWhen(starts: string, ends?: string | null) {
  const from = new Date(starts);
  const start = `${from.toLocaleDateString('en-IN', day)}, ${from.toLocaleTimeString('en-IN', time)}`;
  if (!ends) return start;
  const to = new Date(ends);
  const sameDay = from.toLocaleDateString('en-IN', day) === to.toLocaleDateString('en-IN', day);
  return `${start} to ${sameDay ? '' : to.toLocaleDateString('en-IN', day) + ', '}${to.toLocaleTimeString('en-IN', time)}`;
}
export const eventPrice = (price: unknown) => (Number(price) > 0 ? '₹' + Number(price).toLocaleString('en-IN') : 'Free');
export const EVENT_PICTURE = 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200&auto=format&fit=crop&q=80';

/** An event without an end time counts as over a day after it starts. */
export const eventOver = (event: { starts_at: string; ends_at?: string | null }) => Date.now() > (event.ends_at ? Date.parse(event.ends_at) : Date.parse(event.starts_at) + 86_400_000);
