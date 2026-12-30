/** One line for customers. Map addresses often already end with the city and a pincode. */
export function fullAddress(address = '', city = '', pincode = '') {
  const place = address.trim();
  const line = [place, place.toLowerCase().includes(city.toLowerCase()) ? '' : city].filter(Boolean).join(', ');
  return line && pincode && !/\b[1-9]\d{5}\b/.test(place) ? `${line} ${pincode}` : line;
}
