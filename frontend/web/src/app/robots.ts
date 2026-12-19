import type { MetadataRoute } from 'next';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.gymnationsurat.com';

export default function robots(): MetadataRoute.Robots {
  const allowSearchIndexing = process.env.NEXT_PUBLIC_ALLOW_INDEXING === 'true';

  if (!allowSearchIndexing) {
    return {
      rules: {
        userAgent: '*',
        disallow: '/',
      },
    };
  }

  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/profile', '/checkout', '/login', '/api/'],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
