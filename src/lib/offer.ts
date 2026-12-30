/** How much cheaper the offer is, in whole percent. 0 means there is no offer worth showing. */
export function percentOff(price: unknown, usual: unknown) {
  const now = Number(price);
  const was = Number(usual);
  return now > 0 && was > now ? Math.round((1 - now / was) * 100) : 0;
}
