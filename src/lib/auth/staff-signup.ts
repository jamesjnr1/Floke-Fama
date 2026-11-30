import 'server-only';
import { signPayload, verifyPayload } from '@/lib/auth/session';
import { sendHtmlEmail } from '@/lib/support-email';
import { siteUrl } from '@/lib/utils';

/**
 * Staff email addresses (ADMIN_EMAILS, SALES_EMAILS, ENGINEER_EMAILS) get their role from the address alone, so an
 * account for one must prove the person owns that inbox: registering with a staff address only emails a link to it,
 * and the account (with its password) is made on the page that link opens (app/api/auth/staff/route.ts). Someone who
 * types a staff address into the sign-up form without access to its inbox gets nothing.
 */
export interface StaffInvite {
  k: 'staff';
  name: string;
  email: string;
  phone: string;
  exp: number;
}

const LIFETIME = 30 * 60_000;

export const staffLink = async (p: Omit<StaffInvite, 'k' | 'exp'>) =>
  `${siteUrl}/api/auth/staff?t=${await signPayload({ k: 'staff', ...p, exp: Date.now() + LIFETIME } satisfies StaffInvite)}`;

/** The invite in a link's token, or null if it was changed, is for something else or has expired. */
export async function readStaffInvite(token: string | null | undefined) {
  const p = await verifyPayload<StaffInvite>(token ?? undefined);
  return p && p.k === 'staff' && typeof p.email === 'string' && p.exp > Date.now() ? p : null;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Emails the link to the staff address. False when email isn't set up on the site. */
export async function sendStaffLink(p: Omit<StaffInvite, 'k' | 'exp'>) {
  const url = await staffLink(p);
  return sendHtmlEmail({
    to: [p.email],
    subject: 'Confirm your Flokefama staff account',
    text: `Hello ${p.name},\n\nSomeone asked to set up a Flokefama staff account for this email address. If that was you, open this link within 30 minutes to choose your password:\n\n${url}\n\nIf it wasn't you, ignore this email: no account has been made.`,
    html: `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#16232a;max-width:520px">
<p>Hello ${esc(p.name)},</p>
<p>Someone asked to set up a Flokefama staff account for this email address. If that was you, open the link below within 30 minutes to choose your password.</p>
<p><a href="${esc(url)}" style="display:inline-block;background:#007a4d;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 20px">Set up my staff account</a></p>
<p style="color:#56676e">If it wasn’t you, ignore this email: no account has been made.</p>
</div>`,
  });
}
