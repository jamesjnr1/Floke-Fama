import { validatePreviewUrl } from '@sanity/preview-url-secret';
import { draftMode } from 'next/headers';
import { NextResponse } from 'next/server';
import { sanity } from '@/lib/sanity';

export const dynamic = 'force-dynamic';

/**
 * The Studio's Preview tab opens the site here. The Studio makes a one-time secret (kept in the dataset for a short
 * time); this checks it with the read token, turns on draft mode (unpublished changes, never cached) and opens the
 * page being edited. Without the token or a valid secret, nothing changes.
 */
export async function GET(req: Request) {
  const token = process.env.SANITY_API_READ_TOKEN?.trim();
  if (!sanity || !token) return new NextResponse('Preview isn’t set up yet: SANITY_API_READ_TOKEN is missing.', { status: 503 });
  const { isValid, redirectTo = '/' } = await validatePreviewUrl(sanity.withConfig({ token, useCdn: false }), req.url);
  if (!isValid) return new NextResponse('This preview link has expired. Reopen the Preview tab.', { status: 401 });
  (await draftMode()).enable();
  // Only pages of this site
  const to = redirectTo.startsWith('/') && !redirectTo.startsWith('//') ? redirectTo : '/';
  return NextResponse.redirect(new URL(to, req.url), 307);
}
