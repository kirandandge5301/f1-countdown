/**
 * Vercel Function at /api/push: the server side of race alerts (see server/router.ts).
 * Server code imports with ".js" endings: Vercel runs it as plain Node modules, which need them.
 */
import '../server/fetchAgent.js'; // first: Jolpica refuses Node's default User-Agent
import { handlePush } from '../server/router.js';

export function GET(request: Request): Promise<Response> {
  return handlePush(request);
}

export function POST(request: Request): Promise<Response> {
  return handlePush(request);
}
