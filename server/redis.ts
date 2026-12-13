/**
 * A tiny client for Upstash Redis over its REST API (plain fetch, no library).
 * Every key gets the deployment's prefix, so preview tests never touch real fans' data.
 */
import { keyPrefix, type RedisConfig } from './env.js';

export type Arg = string | number;

/** What the rest of the server needs from Redis; tests use an in-memory stand-in. */
export interface Redis {
  /** One command, e.g. cmd('SET', key, value). Keys are given without the prefix. */
  cmd<T = unknown>(...args: Arg[]): Promise<T>;
  /** Several commands in one request; results in the same order. */
  pipeline(commands: Arg[][]): Promise<unknown[]>;
}

/** Commands whose second word is a key (or several keys) that need the prefix. */
const ONE_KEY = new Set(['GET', 'SET', 'DEL', 'EXPIRE', 'SADD', 'SREM', 'SMEMBERS', 'SISMEMBER', 'SCARD', 'INCR', 'TTL', 'EXISTS']);
const ALL_KEYS = new Set(['MGET']);

export function withPrefix(prefix: string, args: Arg[]): Arg[] {
  const [name, ...rest] = args;
  const command = String(name).toUpperCase();
  if (ALL_KEYS.has(command)) return [command, ...rest.map(k => `${prefix}${k}`)];
  if (ONE_KEY.has(command) && rest.length > 0) return [command, `${prefix}${rest[0]}`, ...rest.slice(1)];
  throw new Error(`Redis command not allowed here: ${command}`);
}

export function createRedis(config: RedisConfig, prefix = keyPrefix()): Redis {
  const call = async (path: string, body: unknown): Promise<unknown> => {
    const resp = await fetch(`${config.url}${path}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${config.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const json = (await resp.json().catch(() => null)) as unknown;
    if (!resp.ok) throw new Error(`Redis error ${resp.status}: ${JSON.stringify(json)}`);
    return json;
  };

  return {
    async cmd<T>(...args: Arg[]) {
      const json = (await call('', withPrefix(prefix, args))) as { result?: T; error?: string };
      if (json?.error) throw new Error(`Redis: ${json.error}`);
      return json.result as T;
    },
    async pipeline(commands: Arg[][]) {
      if (commands.length === 0) return [];
      const json = (await call('/pipeline', commands.map(c => withPrefix(prefix, c)))) as Array<{ result?: unknown; error?: string }>;
      return json.map(item => {
        if (item?.error) throw new Error(`Redis: ${item.error}`);
        return item.result;
      });
    },
  };
}
