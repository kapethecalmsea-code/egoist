import type { NextConfig } from 'next';

const config: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      // images, the 3D badge frames and the song never change under the same name: let phones keep them
      { source: '/:file(.+\\.(?:webp|mp3))', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=86400' }] },
      { source: '/admin', headers: [{ key: 'X-Robots-Tag', value: 'noindex' }] },
      // the alerts service worker must always be fresh
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }, { key: 'Content-Type', value: 'application/javascript; charset=utf-8' }] },
    ];
  },
};

export default config;
