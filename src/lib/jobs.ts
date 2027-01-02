export const JOB_TYPES = { full_time: 'Full time', part_time: 'Part time', temporary: 'Temporary', internship: 'Internship' } as const;
export const PAY_PER = { month: 'a month', day: 'a day', hour: 'an hour' } as const;
export const APPLICATION = { new: 'New', contacted: 'Contacted', hired: 'Hired', rejected: 'Not selected' } as const;

export interface JobApplication { id: string; name: string; phone: string; note: string; status: keyof typeof APPLICATION; createdAt: string }
export interface Job {
  id: string; title: string; description: string; type: keyof typeof JOB_TYPES;
  payMin: number | null; payMax: number | null; payPer: keyof typeof PAY_PER; openings: number;
  status: 'open' | 'closed' | 'removed'; createdAt: string;
  kind: 'shop' | 'service'; business: string; city: string; href: string; gold?: string | false; address?: string; image?: string | null; directions?: string;
  applicants?: number; applications?: JobApplication[]; applied?: keyof typeof APPLICATION;
}

export function jobPay({ payMin, payMax, payPer }: Pick<Job, 'payMin' | 'payMax' | 'payPer'>) {
  const rupees = (value: number) => `₹${value.toLocaleString('en-IN')}`;
  if (!payMin && !payMax) return 'Pay not listed';
  if (payMin && payMax && payMin !== payMax) return `${rupees(payMin)} to ${rupees(payMax)} ${PAY_PER[payPer]}`;
  return `${payMin ? rupees(payMin) : `Up to ${rupees(payMax!)}`} ${PAY_PER[payPer]}`;
}
