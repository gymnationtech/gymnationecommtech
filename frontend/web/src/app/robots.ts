import type { MetadataRoute } from 'next';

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
    },
  };
}
