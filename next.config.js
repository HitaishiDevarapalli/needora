const isUsableKey = (value) => {
  const v = (value || '').trim();
  if (v.length < 16) return false;
  return !/^(your[_-]|replace[_-]|placeholder|changeme|demo[_-]key|test[_-]key)/i.test(v);
};

const resolvedMapsKey =
  [
    process.env.VITE_GOOGLE_MAPS_API_KEY,
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY,
    process.env.GOOGLE_MAPS_SERVER_KEY,
  ].find(isUsableKey) || '';

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  compress: true,
  poweredByHeader: false,
  outputFileTracingRoot: __dirname,
  env: {
    NEXT_PUBLIC_GOOGLE_MAPS_API_KEY: resolvedMapsKey,
  },
  experimental: {
    optimizePackageImports: ['lucide-react', 'framer-motion', 'recharts'],
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 2592000,
    remotePatterns: [
      'images.unsplash.com',
      'images.pexels.com',
      'upload.wikimedia.org',
      'cevnblhplgkthxmcqhcd.supabase.co',
    ].map((hostname) => ({ protocol: 'https', hostname, pathname: '/**' })),
  },
  // Catalogue photos were converted to WebP, but saved listings still point at the .jpg names.
  async rewrites() {
    return [{ source: '/images/catalog/:name.jpg', destination: '/images/catalog/:name.webp' }];
  },
  // Addresses used before the short ones; old links and saved notifications keep working.
  async redirects() {
    return [
      ['/businesses/:slug', '/shops/:slug'],
      ['/businesses', '/shops'],
      ['/videos', '/reels'],
      ['/service/book/:slug', '/services/:slug'],
      ['/profile/become-merchant', '/sell'],
      ['/my-enquiries', '/enquiries'],
    ].map(([source, destination]) => ({ source, destination, permanent: true }));
  },
  async headers() {
    return [
      {
        source: '/images/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/media/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/icon.:ext(png|svg)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=2592000, stale-while-revalidate=86400',
          },
        ],
      },
      {
        source: '/api/categories',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, s-maxage=300, stale-while-revalidate=600',
          },
        ],
      },
      {
        source: '/api/discovery',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, s-maxage=60, stale-while-revalidate=300',
          },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
