import { createHash, timingSafeEqual } from 'node:crypto';
import { draftMode } from 'next/headers';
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
  const res = NextResponse.redirect(new URL('/', req.url), 307);
  res.cookies.set(PREVIEW_COOKIE, '1', { path: '/', maxAge: 60 * 60 * 24 * 7, sameSite: 'lax', secure: true });
  return res;
}
