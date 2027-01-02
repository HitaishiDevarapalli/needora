import { z } from 'zod';

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable();
const words = (most: number) => z.string().trim().max(most).default('');
const rupees = z.number().finite().nonnegative().max(10_000_000);

/** Everything a service partner can put in an agreement. */
export const agreementInput = z.object({
  id: z.string().uuid().optional(),
  appointmentId: z.string().uuid().nullable().default(null),
  title: z.string().trim().min(3, 'Say what the service is.').max(120),
  customerName: z.string().trim().min(2, 'Add the customer’s name.').max(100),
  customerPhone: z.string().regex(/^[6-9]\d{9}$/, 'Add a 10-digit mobile number.'),
  customerAddress: words(300),
  scope: z.string().trim().min(5, 'Write down the work you will do.').max(4000),
  notIncluded: words(2000),
  startDate: day, endDate: day,
  visitFee: rupees, total: rupees.nullable(), advance: rupees,
  paymentTerms: words(500), warranty: words(500), terms: words(4000),
}).refine((row) => !row.startDate || !row.endDate || row.endDate >= row.startDate, 'The end date must be after the start date.')
  .refine((row) => row.total === null || row.advance <= row.total, 'The advance can’t be more than the total price.');
export type AgreementInput = z.input<typeof agreementInput>;

export type AgreementStatus = 'proposed' | 'accepted' | 'declined' | 'completed' | 'cancelled';
export interface Agreement {
  id: string; code: string; status: AgreementStatus; title: string; appointmentId: string | null;
  customerName: string; customerPhone: string; customerAddress: string; scope: string; notIncluded: string;
  startDate: string | null; endDate: string | null; visitFee: number; total: number | null; advance: number;
  paymentTerms: string; warranty: string; terms: string;
  createdAt: string; updatedAt: string; answeredAt: string | null; acceptedName: string; answerNote: string;
  partner?: string; partnerHref?: string;
}

export const asAgreement = (row: Record<string, any>): Agreement => ({
  id: row.id, code: row.share_code || '', status: row.agreement_status, title: row.title || 'Service visit', appointmentId: row.appointment_id || null,
  customerName: row.customer_name || '', customerPhone: row.customer_phone || '', customerAddress: row.customer_address || '', scope: row.scope || '', notIncluded: row.not_included || '',
  startDate: row.start_date || null, endDate: row.end_date || null, visitFee: Number(row.agreed_inspection_fee_inr || 0), total: row.estimated_total_inr == null ? null : Number(row.estimated_total_inr), advance: Number(row.advance_inr || 0),
  paymentTerms: row.payment_terms || '', warranty: row.warranty || '', terms: row.terms || '',
  createdAt: row.created_at, updatedAt: row.updated_at || '', answeredAt: row.answered_at || null, acceptedName: row.accepted_name || '', answerNote: row.answer_note || '',
});

export const AGREEMENT_STATUS: Record<AgreementStatus, string> = { proposed: 'Waiting for the customer', accepted: 'Accepted', declined: 'Not accepted', completed: 'Work finished', cancelled: 'Cancelled' };
export const onDay = (value: string | null) => (value ? new Date(value.length === 10 ? value + 'T00:00:00' : value).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : '');
