export interface MovieItem {
  slug: string;
  title: string;
  language: string;
  format: string;
  ratingPct: number;
  genre: string;
  duration: string;
  certificate: string;
  poster: string;
  synopsis: string;
}

export interface TheatreShowtime {
  id: string;
  time: string;
  period: 'Morning' | 'Afternoon' | 'Evening' | 'Night';
  format: string;
  price: number;
  status: 'Available' | 'Filling Fast';
}

export interface TheatreListing {
  id: string;
  name: string;
  area: string;
  amenities: string[];
  shows: TheatreShowtime[];
}

export const LATEST_MOVIES: MovieItem[] = [
  {
    slug: 'vrushakarma',
    title: 'Vrushakarma (Telugu Movie)',
    language: 'Telugu',
    format: '2D',
    ratingPct: 80,
    genre: 'Action · Drama',
    duration: '2h 28m',
    certificate: 'UA',
    poster: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=600&q=80',
    synopsis: 'A gripping action drama set across coastal Andhra with high-octane stunts and emotional depth.',
  },
  {
    slug: 'idupu-kayitham',
    title: 'Idupu Kayitham (Telugu Movie)',
    language: 'Telugu',
    format: '2D',
    ratingPct: 100,
    genre: 'Romance · Family',
    duration: '2h 15m',
    certificate: 'U',
    poster: 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=600&q=80',
    synopsis: 'A heartwarming small-town romance celebrating family bonds, music, and everyday resilience.',
  },
  {
    slug: 'aakasamlo-oka-tara',
    title: 'Aakasamlo Oka Tara (Telugu Movie)',
    language: 'Telugu',
    format: '2D',
    ratingPct: 88,
    genre: 'Drama · Musical',
    duration: '2h 22m',
    certificate: 'U',
    poster: 'https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=600&q=80',
    synopsis: 'An inspiring journey of a young dreamer finding her voice against all odds.',
  },
  {
    slug: 'alias-rukmini',
    title: 'Alias Rukmini (Telugu Movie)',
    language: 'Telugu',
    format: '2D',
    ratingPct: 85,
    genre: 'Thriller · Mystery',
    duration: '2h 10m',
    certificate: 'UA',
    poster: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=600&q=80',
    synopsis: 'A sharp investigative thriller unraveling secrets hidden behind a quiet neighbourhood.',
  },
  {
    slug: 'dune-part-three',
    title: 'Dune Part Three (English Movie)',
    language: 'English',
    format: '2D · IMAX',
    ratingPct: 94,
    genre: 'Sci-Fi · Adventure',
    duration: '2h 46m',
    certificate: 'UA',
    poster: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=600&q=80',
    synopsis: 'The epic conclusion to the desert saga with breathtaking visuals and towering sound.',
  },
  {
    slug: 'peddi-chronicles',
    title: 'Peddi Chronicles (Telugu Movie)',
    language: 'Telugu',
    format: '2D · 3D',
    ratingPct: 91,
    genre: 'Action · Period',
    duration: '2h 35m',
    certificate: 'UA',
    poster: 'https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=600&q=80',
    synopsis: 'An unforgettable rural sports & action spectacle rooted in Telugu culture.',
  },
];

export const MOVIE_THEATRES: TheatreListing[] = [
  {
    id: 'inox-pvp',
    name: 'INOX: PVP Square Mall',
    area: 'MG Road, Labbipet, Vijayawada',
    amenities: ['M-Ticket', 'Food & Beverage', 'Dolby Atmos'],
    shows: [
      { id: 'pvp-1', time: '10:30 AM', period: 'Morning', format: '2D', price: 220, status: 'Available' },
      { id: 'pvp-2', time: '01:45 PM', period: 'Afternoon', format: '2D', price: 250, status: 'Filling Fast' },
      { id: 'pvp-3', time: '05:15 PM', period: 'Evening', format: '2D', price: 295, status: 'Available' },
      { id: 'pvp-4', time: '09:00 PM', period: 'Night', format: 'IMAX', price: 380, status: 'Filling Fast' },
    ],
  },
  {
    id: 'capital-trendset',
    name: 'Capital Cinemas: Trendset Mall',
    area: 'Benz Circle, Vijayawada',
    amenities: ['M-Ticket', 'Recliner Seats', 'Valet Parking'],
    shows: [
      { id: 'cap-1', time: '11:15 AM', period: 'Morning', format: '2D', price: 200, status: 'Available' },
      { id: 'cap-2', time: '02:30 PM', period: 'Afternoon', format: '2D', price: 240, status: 'Available' },
      { id: 'cap-3', time: '06:20 PM', period: 'Evening', format: '3D', price: 310, status: 'Filling Fast' },
      { id: 'cap-4', time: '09:45 PM', period: 'Night', format: '2D', price: 260, status: 'Available' },
    ],
  },
  {
    id: 'pvr-ripples',
    name: 'PVR: Ripples Mall',
    area: 'Labbipet, Vijayawada',
    amenities: ['M-Ticket', '4K Laser', 'Snack Bar'],
    shows: [
      { id: 'pvr-1', time: '10:00 AM', period: 'Morning', format: '2D', price: 190, status: 'Available' },
      { id: 'pvr-2', time: '04:10 PM', period: 'Afternoon', format: '2D', price: 250, status: 'Available' },
      { id: 'pvr-3', time: '07:30 PM', period: 'Evening', format: '2D', price: 295, status: 'Filling Fast' },
    ],
  },
  {
    id: 'sailaja-nidamanuru',
    name: 'Sailaja Cineplex: Nidamanuru',
    area: 'NH-16 Main Road, Nidamanuru',
    amenities: ['M-Ticket', 'Free Parking'],
    shows: [
      { id: 'sai-1', time: '11:00 AM', period: 'Morning', format: '2D', price: 150, status: 'Available' },
      { id: 'sai-2', time: '02:15 PM', period: 'Afternoon', format: '2D', price: 175, status: 'Available' },
      { id: 'sai-3', time: '06:00 PM', period: 'Evening', format: '2D', price: 195, status: 'Available' },
      { id: 'sai-4', time: '09:15 PM', period: 'Night', format: '2D', price: 195, status: 'Filling Fast' },
    ],
  },
];
