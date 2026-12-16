import type { NextConfig } from 'next';

// Adresse de l'API vers laquelle le site relaie /api/* (ex. https://tomodachi-api.vercel.app).
// Le navigateur ne parle alors qu'au domaine du site : les cookies de session restent « maison »,
// ce que Safari exige quand l'API est sur un autre domaine.
const apiProxy = process.env.API_PROXY_TARGET?.replace(/\/$/, '');

const nextConfig: NextConfig = {
  transpilePackages: ['@tomodachi/design-tokens', '@tomodachi/fixtures', '@tomodachi/client'],
  images: { unoptimized: true },
  async rewrites() {
    return apiProxy ? [{ source: '/api/:path*', destination: `${apiProxy}/api/:path*` }] : [];
  },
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
