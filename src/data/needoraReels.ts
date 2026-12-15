export interface NeedoraReelSprite {
  columns: number;
  rows: number;
  index: number;
}

export interface NeedoraReelItem {
  id: string;
  title: string;
  category: string;
  videoUrl: string;
  thumbnailUrl: string;
  sprite?: NeedoraReelSprite;
  sourceUrl?: string;
}

const SPRITE_VIDEO =
  'https://d2ol7oe51mr4n9.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/04fd3d5f-99d7-476e-98a4-46c08518ffb3.mp4';
const SPRITE_POSTER =
  'https://d2ol7oe51mr4n9.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/b7ebb74a-8c8a-4f7e-8f80-55e2d74ecd05.webp';

export const NEEDORA_REELS: NeedoraReelItem[] = [
  {
    id: 'needora-edit-01',
    title: 'Everyday retail finds',
    category: 'Retail Shops',
    videoUrl: SPRITE_VIDEO,
    thumbnailUrl: SPRITE_POSTER,
    sprite: { columns: 5, rows: 2, index: 0 },
  },
  {
    id: 'needora-edit-02',
    title: 'Personal care essentials',
    category: 'Pharmacies',
    videoUrl: SPRITE_VIDEO,
    thumbnailUrl: SPRITE_POSTER,
    sprite: { columns: 5, rows: 2, index: 1 },
  },
  {
    id: 'needora-edit-03',
    title: 'Coffee around the corner',
    category: 'Restaurants',
    videoUrl: SPRITE_VIDEO,
    thumbnailUrl: SPRITE_POSTER,
    sprite: { columns: 5, rows: 2, index: 2 },
  },
  {
    id: 'needora-edit-04',
    title: 'Discover electronics',
    category: 'Retail Shops',
    videoUrl: SPRITE_VIDEO,
    thumbnailUrl: SPRITE_POSTER,
    sprite: { columns: 5, rows: 2, index: 3 },
  },
  {
    id: 'needora-edit-05',
    title: 'A greener home',
    category: 'Retail Shops',
    videoUrl: SPRITE_VIDEO,
    thumbnailUrl: SPRITE_POSTER,
    sprite: { columns: 5, rows: 2, index: 4 },
  },
  {
    id: 'needora-edit-06',
    title: 'Made with care',
    category: 'Local Services',
    videoUrl: SPRITE_VIDEO,
    thumbnailUrl: SPRITE_POSTER,
    sprite: { columns: 5, rows: 2, index: 5 },
  },
  {
    id: 'needora-edit-07',
    title: 'Meet the makers',
    category: 'Local Services',
    videoUrl: SPRITE_VIDEO,
    thumbnailUrl: SPRITE_POSTER,
    sprite: { columns: 5, rows: 2, index: 6 },
  },
  {
    id: 'needora-edit-08',
    title: 'Your daily essentials',
    category: 'Pharmacies',
    videoUrl: SPRITE_VIDEO,
    thumbnailUrl: SPRITE_POSTER,
    sprite: { columns: 5, rows: 2, index: 7 },
  },
  {
    id: 'needora-edit-09',
    title: 'A favourite coffee spot',
    category: 'Restaurants',
    videoUrl: SPRITE_VIDEO,
    thumbnailUrl: SPRITE_POSTER,
    sprite: { columns: 5, rows: 2, index: 8 },
  },
  {
    id: 'needora-edit-10',
    title: 'Something worth discovering',
    category: 'Retail Shops',
    videoUrl: SPRITE_VIDEO,
    thumbnailUrl: SPRITE_POSTER,
    sprite: { columns: 5, rows: 2, index: 9 },
  },
  {
    id: 'needora-edit-11',
    title: 'Pottery, shaped by hand',
    category: 'Local Services',
    videoUrl: 'https://videos.pexels.com/video-files/28000757/12285800_1280_720_24fps.mp4',
    thumbnailUrl:
      'https://images.pexels.com/videos/28000757/action-art-ceramic-pot-clay-28000757.jpeg?auto=compress&w=480',
    sourceUrl: 'https://www.pexels.com/video/a-person-is-making-a-pottery-with-their-hands-28000757/',
  },
  {
    id: 'needora-edit-12',
    title: 'A fresh cut, close by',
    category: 'Local Services',
    videoUrl: 'https://videos.pexels.com/video-files/4177893/4177893-hd_720_1280_30fps.mp4',
    thumbnailUrl:
      'https://images.pexels.com/videos/4177893/barber-barber-shop-barbering-barbershop-4177893.jpeg?auto=compress&w=480',
    sourceUrl: 'https://www.pexels.com/video/a-man-having-a-haircut-4177893/',
  },
  {
    id: 'needora-edit-13',
    title: 'Fresh market discoveries',
    category: 'Retail Shops',
    videoUrl: 'https://videos.pexels.com/video-files/36483614/15470446_1280_720_60fps.mp4',
    thumbnailUrl:
      'https://images.pexels.com/videos/36483614/pexels-photo-36483614.jpeg?auto=compress&w=480',
    sourceUrl: 'https://www.pexels.com/video/fresh-vegetables-variety-in-market-display-36483614/',
  },
  {
    id: 'needora-edit-14',
    title: 'Flowers for the everyday',
    category: 'Local Services',
    videoUrl: 'https://videos.pexels.com/video-files/34941098/14800837_720_1280_30fps.mp4',
    thumbnailUrl:
      'https://images.pexels.com/videos/34941098/pexels-photo-34941098.jpeg?auto=compress&w=480',
    sourceUrl: 'https://www.pexels.com/video/arranging-beautiful-flowers-in-a-vase-34941098/',
  },
  {
    id: 'needora-edit-15',
    title: 'The craft behind your clothes',
    category: 'Retail Shops',
    videoUrl: 'https://videos.pexels.com/video-files/39984010/17063215_720_1280_30fps.mp4',
    thumbnailUrl:
      'https://images.pexels.com/videos/39984010/pexels-photo-39984010.jpeg?auto=compress&w=480',
    sourceUrl: 'https://www.pexels.com/video/close-up-of-sewing-machine-in-action-39984010/',
  },
  {
    id: 'needora-edit-16',
    title: 'From the neighbourhood bakery',
    category: 'Restaurants',
    videoUrl: 'https://videos.pexels.com/video-files/8094172/8094172-hd_720_1280_25fps.mp4',
    thumbnailUrl:
      'https://images.pexels.com/videos/8094172/pexels-photo-8094172.jpeg?auto=compress&w=480',
    sourceUrl: 'https://www.pexels.com/video/person-doing-kneading-dough-8094172/',
  },
];

export default NEEDORA_REELS;
