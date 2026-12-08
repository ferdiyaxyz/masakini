import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  experimental: {
    turbopackPluginRuntimeStrategy: 'workerThreads',
    serverActions: {
      // Foto menu dikirim dari browser langsung ke Supabase Storage,
      // jadi Server Action cukup menerima payload kecil.
      bodySizeLimit: '1mb',
    },
  },
};

export default nextConfig;
