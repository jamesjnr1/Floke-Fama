import { createHash, timingSafeEqual } from 'node:crypto';
import { cookies, draftMode } from 'next/headers';
import { NextResponse } from 'next/server';
import { PREVIEW_COOKIE, PREVIEW_KEY_SHA256 } from '@/lib/christmas';

export const dynamic = 'force-dynamic';

/**
 * The owner's private preview of the Christmas changes before 25 December. Opening
 * /api/christmas-preview?key=<private key> in a browser turns on draft mode and a preview cookie for that browser
 * only, then opens the home page as it will look on the 25th. /api/christmas-preview?off=1 turns it off again.
 * Nobody else's view of the site changes.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const dm = await draftMode();
  if (url.searchParams.get('off') === '1') {
    dm.disable();
    const res = NextResponse.redirect(new URL('/', req.url), 307);
    res.cookies.delete(PREVIEW_COOKIE);
    return res;
  }
  const key = url.searchParams.get('key') ?? '';
  const given = createHash('sha256').update(key).digest();
  const expected = Buffer.from(PREVIEW_KEY_SHA256, 'hex');
  if (!key || !timingSafeEqual(given, expected)) return new NextResponse('Not found', { status: 404 });
  dm.enable();
  // Draft mode normally ends when the browser closes, while the preview cookie lasts 7 days; the slide would then show
  // but its "Read our Christmas message" button would open "Page not found". Keep both for the same 7 days.
  const jar = await cookies();
  const bypass = jar.get('__prerender_bypass');
  if (bypass) {
    jar.set('__prerender_bypass', bypass.value, { path: '/', httpOnly: true, sameSite: 'none', secure: true, maxAge: 60 * 60 * 24 * 7 });
  }
  // A small page rather than a bare redirect, so a link shared on WhatsApp, email or social media shows the flyer as
  // its preview; a browser goes straight on to the home page (by script, which link-preview fetchers do not run).
  const site = new URL('/', req.url).origin;
  const title = 'Merry Christmas from Flokefama';
  const desc = 'A preview of flokefama.com as it will look on 25 December.';
  const img = `${site}/images/news/christmas-2026-og.jpg`;
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title>
<meta name="robots" content="noindex,nofollow">
<meta name="description" content="${desc}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Flokefama">
<meta property="og:title" content="${title}"><meta property="og:description" content="${desc}">
<meta property="og:image" content="${img}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="The Flokefama Christmas 2026 flyer">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${img}">
</head><body><p><a href="/">Open the Christmas preview</a></p><script>location.replace("/")</script></body></html>`;
  const res = new NextResponse(html, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'private, no-store' } });
  res.cookies.set(PREVIEW_COOKIE, '1', { path: '/', maxAge: 60 * 60 * 24 * 7, sameSite: 'lax', secure: true });
  return res;
}
