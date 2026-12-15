import { Ratelimit } from '@upstash/ratelimit';
import { redis } from './redis';

const loginLimiter = redis
  ? new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(8, '15 m'), prefix: 'coffee-dude:limit:login', analytics: false })
  : null;

const sessionCodeLimiter = redis
  ? new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(12, '15 m'), prefix: 'coffee-dude:limit:session-code', analytics: false })
  : null;

export async function consumeIpLimit(scope: 'login' | 'session-code', ip: string) {
  const limiter = scope === 'login' ? loginLimiter : sessionCodeLimiter;
  if (!limiter) throw new Error('Redis is not configured. Set a valid Upstash REST URL and token in .env.local.');
  return (await limiter.limit(ip)).success;
}
