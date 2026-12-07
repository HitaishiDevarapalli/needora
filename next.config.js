/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  outputFileTracingRoot: __dirname,
  images: {
    remotePatterns: ['images.unsplash.com', 'images.pexels.com', 'upload.wikimedia.org', 'cevnblhplgkthxmcqhcd.supabase.co'].map(hostname => ({ protocol: 'https', hostname, pathname: '/**' })),
  },
};

module.exports = nextConfig;
