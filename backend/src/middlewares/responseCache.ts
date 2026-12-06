import { Request, Response, NextFunction } from 'express';

const PUBLIC_CACHE_TTL_MS = 5 * 60_000; // 5 minutes (auto-cleared on any admin/store mutation)
const responseCache = new Map<string, { body: unknown; expiresAt: number }>();

const SKIP_PREFIXES = [
  '/admin',
  '/auth',
  '/cart',
  '/orders',
  '/checkout',
  '/webhooks',
  '/health',
  '/shipping',
];

export const clearApiCache = () => {
  responseCache.clear();
};

export const apiResponseCache = (req: Request, res: Response, next: NextFunction) => {
  if (req.method !== 'GET') {
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
      clearApiCache();
    }
    return next();
  }

  const path = req.path || '';
  if (SKIP_PREFIXES.some((prefix) => path.startsWith(prefix))) {
    return next();
  }

  const key = req.originalUrl;
  const cached = responseCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    res.setHeader('X-Cache', 'HIT');
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    return res.json(cached.body);
  }

  const originalJson = res.json.bind(res);
  res.json = (body: unknown) => {
    if (res.statusCode >= 200 && res.statusCode < 300) {
      responseCache.set(key, {
        body,
        expiresAt: Date.now() + PUBLIC_CACHE_TTL_MS,
      });
    }
    return originalJson(body);
  };

  next();
};
