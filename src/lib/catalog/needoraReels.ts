import type { StoredVideo } from '@/lib/storage';
import { sameCategory } from './subcategories';

export type HouseReel = StoredVideo & { reelType?: string; href?: string };

const CLIPS: [category: string, slug: string, titles: [string, string]][] = [
  ['Daily Needs', 'daily-needs', ['Vegetables, fruits and milk near you', 'Kirana stores near you']],
  ['Restaurants', 'restaurants', ['Tiffins, biryani and sweets near you', 'Bakeries, burgers and ice cream']],
  ['Hospitals', 'hospitals', ['Doctors, dentists and lab tests', 'Care for women and children']],
  ['Flexi Printing', 'flexi-printing', ['Flexi banners and shop boards', 'Visiting cards and wedding cards']],
  ['Education', 'education', ['Schools, tuition and computer classes', 'Music, driving and language classes']],
  ['Electronics', 'electronics', ['ACs, fridges and washing machines', 'Mobiles, laptops and audio']],
  ['Beauty Parlour', 'beauty-parlour', ['Bridal makeup and nail art', 'Hair stylists and massage']],
];
/** Needora's own clips. They belong to no business, so they say Needora and lead to the category. */
const HOUSE: HouseReel[] = [0, 1].flatMap((part) => CLIPS.map(([category, slug, titles], at) => ({
  id: `needora${part}${at}`,
  title: titles[part], caption: titles[part], category, href: `/categories/${slug}`,
  videoUrl: `/clips/${slug}-${part + 1}.mp4`, thumbnailUrl: `/clips/${slug}-${part + 1}.webp`,
  merchantId: '', merchantName: 'Needora', likes: [], comments: [], views: 0, createdAt: '2027-01-02T00:00:00Z',
})));
export const houseHref = (id: string) => HOUSE.find((reel) => reel.id === id)?.href;

/** Real reels first. Needora's clips leave a category once its businesses have posted three. */
export const withHouseReels = <T extends { category?: string }>(reels: T[]): (T | HouseReel)[] =>
  [...reels, ...HOUSE.filter((house) => reels.filter((reel) => sameCategory(house.category, reel.category || '')).length < 3)];
