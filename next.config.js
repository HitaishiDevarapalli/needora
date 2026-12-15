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
  outputFileTracingRoot: __dirname,
  env: {
    NEXT_PUBLIC_GOOGLE_MAPS_API_KEY: resolvedMapsKey,
  },
  images: {
    remotePatterns: [
      'images.unsplash.com',
      'images.pexels.com',
      'upload.wikimedia.org',
      'cevnblhplgkthxmcqhcd.supabase.co',
    ].map((hostname) => ({ protocol: 'https', hostname, pathname: '/**' })),
  },
};

module.exports = nextConfig;
