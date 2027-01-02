import photos from '@/data/servicePhotos.json';
import { categoryKey, sameCategory, type Subcategory } from './subcategories';

/** A picture to start with for each service, until a business near you has one of its own. */
const START = photos as Record<string, { file: string }>;
const fileOf = (key: string) => START[key]?.file;
/** The service that stands for a whole category. */
const FACE: Record<string, string> = { restaurants: 'biryani', hospitals: 'doctors', 'flexi-printing': 'flexi-banners', education: 'schools', electronics: 'tvs', 'beauty-spa': 'salons', grocery: 'vegetables' };

type Listing = Record<string, any>;
/** What the businesses uploaded in their dashboards comes first: the newest product or service that fits the name. */
export function serviceImage(category: string, sub: Pick<Subcategory, 'slug' | 'words' | 'name'>, listings: Listing[] = []) {
  const own = listings.find((row) => row.image && !row.sample && sameCategory(category, row.category || row.shopCategory || '') && (String(row.subcategory || '').toLowerCase() === sub.name.toLowerCase() || sub.words.test(String(row.name || '').toLowerCase())));
  return { src: (own?.image as string | undefined) || fileOf(`${categoryKey(category)}/${sub.slug}`), own: Boolean(own) };
}
export const categoryImage = (category: string) => fileOf(`${categoryKey(category)}/${FACE[categoryKey(category)]}`);
