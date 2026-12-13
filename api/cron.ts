/**
 * Vercel Function at /api/cron, called once a day by Vercel's free cron (vercel.json, live site
 * only). Makes sure the hourly alarm clock is set, then plans the next day of alerts.
 */
import '../server/fetchAgent.js'; // first: Jolpica refuses Node's default User-Agent
import { handleCron } from '../server/router.js';

export function GET(request: Request): Promise<Response> {
  return handleCron(request);
}
