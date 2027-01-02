/** The only categories Needora offers. Every list, form and menu starts from here; the admin can add more in the database. */
export interface OurCategory { slug: string; name: string; icon: string; type: 'shop' | 'service'; text: string }

export const OUR_CATEGORIES: OurCategory[] = [
  { slug: 'daily-needs', name: 'Daily Needs', icon: 'ShoppingBasket', type: 'shop', text: 'Kirana, vegetables, fruits, milk and everything for the kitchen.' },
  { slug: 'restaurants', name: 'Restaurants', icon: 'Utensils', type: 'shop', text: 'Biryani, tiffins, bakeries, sweets and cafes near you.' },
  { slug: 'hospitals', name: 'Hospitals', icon: 'Stethoscope', type: 'service', text: 'Hospitals, clinics, doctors, dentists and lab tests near you.' },
  { slug: 'flexi-printing', name: 'Flexi Printing', icon: 'Printer', type: 'shop', text: 'Flexi banners, boards, posters, cards and stickers.' },
  { slug: 'education', name: 'Education', icon: 'GraduationCap', type: 'service', text: 'Schools, tuition, coaching and training near you.' },
  { slug: 'electronics', name: 'Electronics', icon: 'Tv', type: 'shop', text: 'TVs, ACs, phones, laptops and home appliances.' },
  { slug: 'beauty-parlour', name: 'Beauty Parlour', icon: 'Scissors', type: 'service', text: 'Haircuts, facials, bridal makeup and mehndi.' },
];
