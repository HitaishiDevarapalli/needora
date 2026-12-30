import type { MetadataRoute } from 'next';

/** Lets phones and computers install Needora as an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'Needora',
    short_name: 'Needora',
    description: 'Find nearby shops, services and products, and contact them directly.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#ffffff',
    lang: 'en-IN',
    categories: ['shopping', 'business', 'lifestyle'],
    icons: [
      { src: '/app/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/app/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/app/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'Find a service', url: '/services' },
      { name: 'My account', url: '/profile' },
      { name: 'Shop dashboard', url: '/retailer' },
      { name: 'Service dashboard', url: '/service-partner' },
    ],
  };
}
