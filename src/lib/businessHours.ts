export type DayHours = { open: string; close: string; isClosed?: boolean };
export type WeeklyHours = Record<string, DayHours>;
export type OpenState = { open: boolean; label: string };

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const toMinutes = (value: string | undefined) => {
  const match = /^(\d{1,2}):(\d{2})/.exec(value || '');
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
};
const clock = (minutes: number) => {
  const h = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'am' : 'pm'}`;
};

/**
 * Open or closed right now, in Indian time. Returns null when the merchant has
 * not published hours, so the page can stay silent instead of guessing.
 */
export function getOpenState(hours: unknown, temporarilyClosed = false, now = new Date()): OpenState | null {
  if (temporarilyClosed) return { open: false, label: 'Temporarily closed' };
  if (!hours || typeof hours !== 'object' || Array.isArray(hours) || !Object.keys(hours).length) return null;
  const week = hours as WeeklyHours;
  const local = new Date(now.getTime() + 330 * 60_000); // IST has no daylight saving.
  const day = local.getUTCDay();
  const time = local.getUTCHours() * 60 + local.getUTCMinutes();
  const slot = (offset: number) => {
    const index = (day + offset + 7) % 7;
    const row = week[String(index)];
    const open = toMinutes(row?.open);
    const close = toMinutes(row?.close);
    if (!row || row.isClosed || open === null || close === null || open === close) return null;
    return { index, open, close, overnight: close < open };
  };

  const yesterday = slot(-1);
  if (yesterday?.overnight && time < yesterday.close) return { open: true, label: `Open until ${clock(yesterday.close)}` };
  const today = slot(0);
  if (today && time >= today.open && (today.overnight || time < today.close)) {
    return { open: true, label: `Open until ${clock(today.close)}` };
  }
  if (today && time < today.open) return { open: false, label: `Opens ${clock(today.open)}` };
  for (let i = 1; i <= 7; i++) {
    const next = slot(i);
    if (next) return { open: false, label: `Opens ${i === 1 ? 'tomorrow' : DAYS[next.index]} ${clock(next.open)}` };
  }
  return { open: false, label: 'Closed' };
}
