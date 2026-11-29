import type { Instrumentation } from 'next';

/**
 * Every error in the site's own code (pages, portals, APIs, background jobs) is recorded for Site health in the admin
 * console (lib/monitor.ts), and the admins are emailed the first time a new kind of error appears. Only on the
 * Node.js runtime: the database client doesn't run in the edge runtime.
 */
export const onRequestError: Instrumentation.onRequestError = async (error, request) => {
  // A form from a tab opened before the latest deployment (or a bot posting made-up actions): nothing on the site is
  // broken, and the visitor's page reloads itself (components/site-error-view.tsx), so it isn't recorded or emailed
  if (/failed[- ]to[- ]find[- ]server[- ]action/i.test((error as Error)?.message ?? '')) return;
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { recordError } = await import('./lib/monitor');
    const err = error as Error & { digest?: string };
    await recordError({ message: `${err.name && err.name !== 'Error' ? `${err.name}: ` : ''}${err.message}`, path: request.path, source: 'server', digest: err.digest });
  }
};
