import { Request, Response, NextFunction } from 'express';
import { ErrorCode } from '../utils/response';
import { logger } from '../utils/logger';

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const stores = new Map<string, Map<string, RateLimitEntry>>();

/**
 * 基于内存的简易限流中间件。
 * 生产环境建议替换为 Redis 实现以支持多实例部署。
 */
export function rateLimit(opts: { windowMs: number; max: number; keyPrefix?: string }) {
  const { windowMs, max, keyPrefix = 'global' } = opts;

  if (!stores.has(keyPrefix)) {
    stores.set(keyPrefix, new Map());
  }
  const store = stores.get(keyPrefix)!;

  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of store) {
      if (entry.resetAt <= now) store.delete(key);
    }
  }, windowMs);

  return (req: Request, res: Response, next: NextFunction) => {
    const key = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const entry = store.get(key);

    if (!entry || entry.resetAt <= now) {
      store.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    entry.count++;
    if (entry.count > max) {
      const retryAfter = Math.ceil((entry.resetAt - now) / 1000);
      logger.warn('RATE_LIMIT', `IP ${key} 被限流`, { keyPrefix, count: entry.count, max });
      res.set('Retry-After', String(retryAfter));
      return res.status(429).json({
        code: ErrorCode.RATE_LIMITED,
        message: '请求过于频繁，请稍后再试',
        data: null,
      });
    }

    next();
  };
}

export const smsRateLimit = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  keyPrefix: 'sms',
});

export const loginRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  keyPrefix: 'login',
});
