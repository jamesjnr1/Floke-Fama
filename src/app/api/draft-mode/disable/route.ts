import { draftMode } from 'next/headers';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/** Leaves the Studio's preview: back to the published site. */
export async function GET(req: Request) {
  (await draftMode()).disable();
  return NextResponse.redirect(new URL('/', req.url), 307);
}
