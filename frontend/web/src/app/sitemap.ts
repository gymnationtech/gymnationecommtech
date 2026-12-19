import type { MetadataRoute } from 'next';
import { fetchProductsServer } from '../lib/serverData';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.gymnationsurat.com';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticRoutes: Array<{
    path: string;
    changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'];
    priority: number;
  }> = [
    { path: '', changeFrequency: 'daily', priority: 1.0 },
    { path: '/products', changeFrequency: 'daily', priority: 0.9 },
    { path: '/membership', changeFrequency: 'weekly', priority: 0.9 },
    { path: '/about', changeFrequency: 'monthly', priority: 0.7 },
    { path: '/why-us', changeFrequency: 'monthly', priority: 0.7 },
    { path: '/gallery', changeFrequency: 'weekly', priority: 0.7 },
    { path: '/testimonials', changeFrequency: 'weekly', priority: 0.7 },
    { path: '/faq', changeFrequency: 'monthly', priority: 0.6 },
    { path: '/contact', changeFrequency: 'monthly', priority: 0.8 },
    { path: '/track-order', changeFrequency: 'monthly', priority: 0.5 },
    { path: '/privacy-policy', changeFrequency: 'yearly', priority: 0.3 },
    { path: '/refund-policy', changeFrequency: 'yearly', priority: 0.3 },
    { path: '/shipping-policy', changeFrequency: 'yearly', priority: 0.3 },
    { path: '/terms', changeFrequency: 'yearly', priority: 0.3 },
  ];

  const entries: MetadataRoute.Sitemap = staticRoutes.map((r) => ({
    url: `${SITE_URL}${r.path}`,
    lastModified: now,
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }));

  try {
    const products = await fetchProductsServer();
    if (Array.isArray(products)) {
      for (const p of products) {
        if (p?.slug) {
          entries.push({
            url: `${SITE_URL}/products/${p.slug}`,
            lastModified: p.updatedAt ? new Date(p.updatedAt) : now,
            changeFrequency: 'daily',
            priority: 0.85,
          });
        }
      }
    }
  } catch {
    // non-blocking
  }

  return entries;
}
