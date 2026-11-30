import { NextResponse } from 'next/server';
import { accountExists, hashPassword, saveAccount } from '@/lib/auth/accounts';
import { readStaffInvite } from '@/lib/auth/staff-signup';
import { roleFor } from '@/lib/auth/users';

export const dynamic = 'force-dynamic';

/**
 * The page a staff confirmation email opens (lib/auth/staff-signup.ts): choose a password, and the staff account is
 * made. Opening the link changes nothing (email scanners open links); only sending the form makes the account.
 */
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

const page = (body: string, status = 200) =>
  new NextResponse(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Flokefama staff account</title>
<style>body{margin:0;background:#f4f6f5;font-family:system-ui,Arial,sans-serif;color:#16232a}main{max-width:420px;margin:12vh auto;padding:32px;background:#fff}h1{font-size:24px;margin:0 0 8px}p{line-height:1.6;color:#56676e}label{display:grid;gap:6px;margin-top:16px;font-size:14px;font-weight:600}input{height:46px;border:1px solid #d5dbd8;padding:0 12px;font-size:16px}button,a.b{display:inline-block;margin-top:22px;height:48px;padding:0 22px;border:0;background:#007a4d;color:#fff;font-weight:700;font-size:16px;cursor:pointer;text-decoration:none;line-height:48px}.e{color:#b81d24;font-weight:600}</style>
</head><body><main>${body}</main></body></html>`,
    { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } },
  );

const expired = () => page('<h1>This link has expired</h1><p>Links last 30 minutes. Register again with your staff email to get a new one.</p><a class="b" href="/login?mode=register">Register again</a>', 410);

const loginFor = (email: string) => (roleFor(email) === 'engineer' ? '/engineer/login' : '/admin/login');

const form = (t: string, name: string, email: string, error = '') =>
  page(`<h1>Set up your staff account</h1><p>${esc(name)}, choose a password for <strong>${esc(email)}</strong>.</p>${error ? `<p class="e">${esc(error)}</p>` : ''}
<form method="post"><input type="hidden" name="t" value="${esc(t)}">
<label>Password<input name="password" type="password" autocomplete="new-password" minlength="8" required></label>
<label>Confirm password<input name="confirm" type="password" autocomplete="new-password" required></label>
<button type="submit">Create my account</button></form>`);

export async function GET(req: Request) {
  const t = new URL(req.url).searchParams.get('t') ?? '';
  const invite = await readStaffInvite(t);
  if (!invite) return expired();
  if (await accountExists(invite.email)) return page(`<h1>Your account is ready</h1><p>${esc(invite.email)} already has an account.</p><a class="b" href="${loginFor(invite.email)}">Sign in</a>`);
  return form(t, invite.name, invite.email);
}

export async function POST(req: Request) {
  const data = await req.formData();
  const t = String(data.get('t') ?? '');
  const invite = await readStaffInvite(t);
  if (!invite) return expired();
  // Still a staff address (the lists may have changed since the email was sent)
  if (roleFor(invite.email) === 'client') return expired();
  const password = String(data.get('password') ?? '');
  if (password.length < 8 || password.length > 200) return form(t, invite.name, invite.email, 'Use at least 8 characters.');
  if (password !== String(data.get('confirm') ?? '')) return form(t, invite.name, invite.email, 'The passwords don’t match.');
  if (!(await accountExists(invite.email))) {
    const { salt, hash } = await hashPassword(password);
    const ok = await saveAccount({ id: `stf-${crypto.randomUUID().slice(0, 8)}`, name: invite.name, email: invite.email.trim().toLowerCase(), organisation: 'Flokefama', phone: invite.phone, salt, hash }).then(() => true, () => false);
    if (!ok) return form(t, invite.name, invite.email, 'The account couldn’t be saved just now. Please try again in a minute.');
  }
  return NextResponse.redirect(new URL(`${loginFor(invite.email)}?ready=1`, req.url), 303);
}
