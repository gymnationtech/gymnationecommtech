import { Request, Response, NextFunction } from 'express';
import { broadcastLiveEvent } from '../services/realtime/liveEvents.js';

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
  '/events',
];

const resolveLiveEventScope = (path: string): 'store' | 'admin' | 'all' | null => {
  if (path.startsWith('/admin/auth') || path.startsWith('/auth') || path.startsWith('/cart')) {
    return null;
  }
  if (path.startsWith('/admin')) {
    return 'all';
  }
  if (
    path.startsWith('/checkout') ||
    path.startsWith('/orders') ||
    path.startsWith('/personal-training') ||
    path.startsWith('/leads') ||
    path.startsWith('/contact') ||
    path.startsWith('/memberships') ||
    path.startsWith('/webhooks')
  ) {
    return 'admin';
  }
  return null;
};

export const clearApiCache = () => {
  responseCache.clear();
};

export const apiResponseCache = (req: Request, res: Response, next: NextFunction) => {
  const path = req.path || '';

  if (req.method !== 'GET') {
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
      clearApiCache();
      const scope = resolveLiveEventScope(path);
      if (scope) {
        res.on('finish', () => {
          if (res.statusCode >= 200 && res.statusCode < 400) {
            clearApiCache();
            broadcastLiveEvent({
              scope,
              entity: path.split('/').filter(Boolean).slice(0, 2).join('/') || 'resource',
              method: req.method,
              ts: Date.now(),
            });
          }
        });
      }
    }
    return next();
  }

  if (SKIP_PREFIXES.some((prefix) => path.startsWith(prefix))) {
    return next();
  }

  const key = req.originalUrl;
  const cached = responseCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    res.setHeader('X-Cache', 'HIT');
    res.setHeader('Cache-Control', 'no-cache');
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
