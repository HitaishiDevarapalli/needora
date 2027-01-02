/** Where the money is, in plain words. */
export function payment({ paymentMethod, paymentStatus, orderStatus }: { paymentMethod: string; paymentStatus: string; orderStatus: string }) {
  if (paymentStatus === 'refunded') return 'Payment returned';
  if (orderStatus === 'cancelled') return paymentStatus === 'paid' ? 'Refund being checked by Needora' : 'Nothing to pay';
  if (paymentStatus === 'paid') return 'Paid';
  if (paymentStatus === 'failed') return 'Payment failed';
  return { cod: 'Pay when it arrives', in_store_pickup: 'Pay at the shop' }[paymentMethod] || 'Not paid yet';
}
