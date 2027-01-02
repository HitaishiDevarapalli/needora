import { onDay, type Agreement } from '@/lib/agreements';

const rupees = (value: number) => `₹${value.toLocaleString('en-IN')}`;
function Part({ title, children }: { title: string; children?: React.ReactNode }) {
  return children ? <section className="border-t border-[#E6EEEB] py-4"><h3 className="font-bold">{title}</h3><div className="mt-1 whitespace-pre-line leading-relaxed text-[#2C4643]">{children}</div></section> : null;
}

/** One agreement in plain words, the same for the customer, the partner and the admin. */
export default function AgreementText({ agreement: it }: { agreement: Agreement }) {
  const money = [
    it.visitFee > 0 && ['Visit fee', rupees(it.visitFee)],
    ['Total price', it.total === null ? 'To be agreed after the visit' : rupees(it.total)],
    it.advance > 0 && ['Advance', rupees(it.advance)],
    it.advance > 0 && it.total !== null && ['Left to pay after', rupees(it.total - it.advance)],
  ].filter(Boolean) as string[][];
  return (
    <div>
      <dl className="grid gap-4 pb-4 sm:grid-cols-2">
        <div><dt className="text-sm text-[#546C68]">Service partner</dt><dd className="font-semibold">{it.partner || 'Service partner'}</dd></div>
        <div><dt className="text-sm text-[#546C68]">Customer</dt><dd className="font-semibold">{it.customerName || 'Customer'}{it.customerPhone && <span className="block font-normal text-[#2C4643]">{it.customerPhone}</span>}{it.customerAddress && <span className="block font-normal text-[#2C4643]">{it.customerAddress}</span>}</dd></div>
      </dl>
      <Part title="The work">{it.scope}</Part>
      <Part title="Not included">{it.notIncluded}</Part>
      <Part title="Dates">{[it.startDate && `Starts ${onDay(it.startDate)}`, it.endDate && `Ends ${onDay(it.endDate)}`].filter(Boolean).join('\n')}</Part>
      <section className="border-t border-[#E6EEEB] py-4">
        <h3 className="font-bold">Price</h3>
        <dl className="mt-2 max-w-sm space-y-1.5">{money.map(([label, value]) => <div key={label} className="flex justify-between gap-4"><dt className="text-[#2C4643]">{label}</dt><dd className="text-right font-semibold">{value}</dd></div>)}</dl>
        {it.paymentTerms && <p className="mt-2 whitespace-pre-line text-[#2C4643]">{it.paymentTerms}</p>}
      </section>
      <Part title="Warranty">{it.warranty}</Part>
      <Part title="Terms">{it.terms}</Part>
      {it.answeredAt && ['accepted', 'completed'].includes(it.status) && it.acceptedName && <p className="border-t border-[#E6EEEB] pt-4 font-semibold text-[#095A54]">Accepted by {it.acceptedName} on {onDay(it.answeredAt)}</p>}
      {it.answeredAt && it.status === 'declined' && <p className="border-t border-[#E6EEEB] pt-4 font-semibold text-[#B42318]">Not accepted on {onDay(it.answeredAt)}{it.answerNote && `: ${it.answerNote}`}</p>}
    </div>
  );
}
