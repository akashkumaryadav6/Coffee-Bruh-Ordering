import { Redis } from '@upstash/redis';

function hasConfiguredRedis():boolean{
  const url=process.env.UPSTASH_REDIS_REST_URL||process.env.KV_REST_API_URL;
  const token=process.env.UPSTASH_REDIS_REST_TOKEN||process.env.KV_REST_API_TOKEN;
  if(!url||!token)return false;
  try{const parsed=new URL(url);return parsed.protocol==='https:'&&parsed.hostname.includes('.')&&!parsed.hostname.includes('...')&&!parsed.hostname.toLowerCase().includes('example')}catch{return false}
}

// Redis.fromEnv supports both UPSTASH_* and Vercel KV_REST_API_* variables.
// Guard placeholder values so Next.js can build before local credentials exist.
export const redis:Redis|null=hasConfiguredRedis()?Redis.fromEnv({cache:'no-store'}):null;

export function needRedis():Redis{
  if(!redis)throw new Error('Redis is not configured. Set a valid Upstash REST URL and token in .env.local.');
  return redis;
}
