import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  distDir: '.next-official',
  poweredByHeader: false,
  reactStrictMode: true,
};

export default nextConfig;
