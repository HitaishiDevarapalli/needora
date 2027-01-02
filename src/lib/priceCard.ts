import { TOP_PRICE } from '@/lib/topPrice';
import { z } from 'zod';

/** A hotel's menu card or a shop's rate card: photos of the printed card, a typed list, or both. */
export const MAX_STORE_PHOTOS = 20;
export const MAX_CARD_PHOTOS = 10;
export const MAX_CARD_ITEMS = 200;

export const pictureUrl = z.string().max(2000).regex(/^(https:\/\/|\/(?!\/))[^\s"'<>]+$/);
export const priceCardSchema = z.object({
  kind: z.enum(['menu', 'rate']),
  photos: z.array(pictureUrl).max(MAX_CARD_PHOTOS),
  sections: z.array(z.object({
    title: z.string().trim().max(80),
    items: z.array(z.object({
      name: z.string().trim().min(1).max(150),
      price: z.number().positive().max(TOP_PRICE).nullable(),
      note: z.string().trim().max(60),
    })).max(MAX_CARD_ITEMS),
  })).max(30),
}).refine((card) => card.sections.reduce((sum, section) => sum + section.items.length, 0) <= MAX_CARD_ITEMS);
export type PriceCard = z.infer<typeof priceCardSchema>;

export const CARD_NAME = { menu: 'Menu card', rate: 'Rate card' } as const;
/** Places that serve food have a menu; everyone else has rates. */
export const cardKindFor = (category?: string | null): PriceCard['kind'] =>
  (/food|restaurant|hotel|dining|caf[eé]|coffee|baker|sweet|tiffin|biryani|mess\b|juice|cater|snack|ice.?cream/i.test(category || '') ? 'menu' : 'rate');

/** What was saved, or null when there is nothing in it to show. */
export function readCard(value: unknown): PriceCard | null {
  const card = priceCardSchema.safeParse(value);
  return card.success && (card.data.photos.length || card.data.sections.some((section) => section.items.length)) ? card.data : null;
}
export const readPhotos = (value: unknown): string[] => (Array.isArray(value) ? value.filter((url) => pictureUrl.safeParse(url).success).slice(0, MAX_STORE_PHOTOS) : []);
