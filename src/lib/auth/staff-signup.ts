import 'server-only';
import { signPayload, verifyPayload } from '@/lib/auth/session';
import { sendHtmlEmail } from '@/lib/support-email';
import { siteUrl } from '@/lib/utils';
import { renderEmail } from '@/lib/email-layout';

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

/** Emails the link to the staff address. False when email isn't set up on the site. */
export async function sendStaffLink(p: Omit<StaffInvite, 'k' | 'exp'>) {
  const url = await staffLink(p);
  const subject = 'Confirm your Flokefama staff account';
  const { html, text } = renderEmail({
    subject,
    kicker: 'Staff account',
    hero: 'Confirm your staff account',
    title: `Hello ${p.name},`,
    intro: 'Someone asked to set up a Flokefama staff account for this email address. If that was you, open the link below within 30 minutes to choose your password.',
    button: { href: url, label: 'Set up my staff account' },
    rows: [
      { icon: 'mail', label: 'Email address', value: p.email },
      { icon: 'clock', label: 'The link works for', value: '30 minutes' },
      { icon: 'key', label: 'Not you?', value: 'Ignore this email: no account has been made.' },
    ],
    footer: 'Sent by flokefama.com because a staff account was requested for this address.',
  });
  return sendHtmlEmail({ to: [p.email], subject, html, text });
}
