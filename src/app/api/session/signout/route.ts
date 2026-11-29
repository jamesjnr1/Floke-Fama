import { NextResponse } from 'next/server';
import { SESSION_COOKIE } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

/**
 * Signing out of the site from the menu. A plain form post to this address (not a Server Action), so a tab opened
 * before a new deployment still signs out instead of failing with "Failed to find Server Action".
 */
export async function POST(req: Request) {
  const res = NextResponse.redirect(new URL('/login?signedout=1', req.url), 303);
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
