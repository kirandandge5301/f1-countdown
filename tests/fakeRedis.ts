import type { Arg, Redis } from '../server/redis.js';

/** An in-memory stand-in for Upstash Redis: just the commands the server uses. */
export function fakeRedis(): Redis & { data: Map<string, string>; sets: Map<string, Set<string>>; calls: string[][] } {
  const data = new Map<string, string>();
  const sets = new Map<string, Set<string>>();
  const calls: string[][] = [];

  const run = (args: Arg[]): unknown => {
    const [name, ...rest] = args.map(String);
    calls.push([name, ...rest]);
    switch (name.toUpperCase()) {
      case 'GET':
        return data.get(rest[0]) ?? null;
      case 'SET': {
        const [key, value, ...opts] = rest;
        if (opts.includes('NX') && data.has(key)) return null;
        data.set(key, value);
        return 'OK';
      }
      case 'DEL':
        return rest.reduce((n, k) => n + (data.delete(k) || sets.delete(k) ? 1 : 0), 0);
      case 'EXISTS':
        return rest.filter(k => data.has(k) || sets.has(k)).length;
      case 'INCR': {
        const next = Number(data.get(rest[0]) ?? 0) + 1;
        data.set(rest[0], String(next));
        return next;
      }
      case 'EXPIRE':
        return 1;
      case 'SADD': {
        const set = sets.get(rest[0]) ?? new Set<string>();
        sets.set(rest[0], set);
        const before = set.size;
        rest.slice(1).forEach(v => set.add(v));
        return set.size - before;
      }
      case 'SREM': {
        const set = sets.get(rest[0]);
        if (!set) return 0;
        return rest.slice(1).reduce((n, v) => n + (set.delete(v) ? 1 : 0), 0);
      }
      case 'SMEMBERS':
        return [...(sets.get(rest[0]) ?? [])];
      case 'SCARD':
        return sets.get(rest[0])?.size ?? 0;
      case 'MGET':
        return rest.map(k => data.get(k) ?? null);
      default:
        throw new Error(`fake redis: ${name} not supported`);
    }
  };

  return {
    data,
    sets,
    calls,
    async cmd<T>(...args: Arg[]) {
      return run(args) as T;
    },
    async pipeline(commands: Arg[][]) {
      return commands.map(run);
    },
  };
}
