import {constants} from 'node:fs';
import {access, mkdir} from 'node:fs/promises';
import path from 'node:path';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const startedAt = Date.now();

/**
 * Liveness/readiness endpoint for Nginx, systemd and uptime monitoring.
 *
 * The ISR cache must be writable: without it Next.js cannot store revalidated
 * pages and `revalidate = 300` silently degrades to per-request rendering.
 * Next 16 writes route/page data to `.next/server/route-cache`; `.next/cache`
 * is kept for the remaining data/image cache. Deployments set FLAIA_CACHE_DIR
 * to a persistent per-colour directory that holds both.
 */
async function cacheStatus() {
  const base = process.env.FLAIA_CACHE_DIR;
  const dirs = base
    ? [base, path.join(base, 'route-cache'), path.join(base, 'cache')]
    : [
        path.join(process.cwd(), '.next', 'server', 'route-cache'),
        path.join(process.cwd(), '.next', 'cache'),
      ];

  try {
    for (const dir of dirs) {
      await mkdir(dir, {recursive: true});
      await access(dir, constants.W_OK);
    }
    return {writable: true};
  } catch {
    return {writable: false};
  }
}

export async function GET() {
  const cache = await cacheStatus();
  const body = {
    ok: cache.writable,
    release: process.env.FLAIA_RELEASE ?? 'unknown',
    color: process.env.FLAIA_COLOR ?? 'unknown',
    uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
    cache,
    timestamp: new Date().toISOString(),
  };

  return Response.json(body, {
    status: body.ok ? 200 : 503,
    headers: {'Cache-Control': 'no-store'},
  });
}
