import catalog from '../../public/needora-reels-catalog.json';
import type { StoredVideo } from './storage';

export type ReelSprite = { columns: number; rows: number; index: number };
export type ReelItem = StoredVideo & { editorial?: boolean; sprite?: ReelSprite; sourceUrl?: string };

// Editorial discovery footage is separate from partner posts and their database interactions.
export const EDITORIAL_REELS: ReelItem[] = catalog.map(clip => ({
  id: clip.id, title: clip.title, category: clip.category,
  caption: 'Needora Edit — local discovery inspiration. Explore real shops and service providers on Needora.',
  videoUrl: clip.videoUrl, thumbnailUrl: clip.thumbnailUrl,
  merchantId: '', merchantName: 'Needora Edit', editorial: true,
  sprite: 'sprite' in clip ? clip.sprite : undefined,
  sourceUrl: 'sourceUrl' in clip ? clip.sourceUrl : undefined,
  likes: [], comments: [], views: 0, createdAt: '',
}));
