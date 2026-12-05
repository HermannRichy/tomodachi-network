import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@tomodachi/design-tokens', '@tomodachi/fixtures', '@tomodachi/client'],
  images: { unoptimized: true },
  // Le service worker doit toujours être relu pour que les mises à jour arrivent.
  async headers() {
    return [
      {
        source: '/sw.js',
        headers: [
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
          { key: 'Content-Type', value: 'application/javascript; charset=utf-8' },
        ],
      },
    ];
  },
  turbopack: {
    // Le paquet partagé @tomodachi/client a ses propres copies de développement : on force celles du web
    // pour n'avoir qu'un seul React et un seul React Query.
    resolveAlias: {
      react: './node_modules/react',
      'react-dom': './node_modules/react-dom',
      '@tanstack/react-query': './node_modules/@tanstack/react-query',
    },
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
