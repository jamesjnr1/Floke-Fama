import 'server-only';
import { esc as escape, renderEmail, type EmailIcon } from '@/lib/email-layout';

/**
 * Support requests by email, through Brevo (brevo.com, free for up to 300 emails a day). Set BREVO_API_KEY
 * (Brevo → SMTP & API → API keys) and the sender, BREVO_SENDER_EMAIL: an address confirmed in Brevo → Senders
 * (one click in a confirmation email, no website or DNS changes). Two inboxes, nothing else: quote requests from
 * the shop go to info@flokefama.com, and service requests from the Support page to support@flokefama.com
 * (QUOTE_EMAIL_TO / SERVICE_EMAIL_TO only to change them). Without the key this does nothing and returns false.
 */
const key = () => process.env.BREVO_API_KEY?.trim();
const api = () => (process.env.BREVO_API_URL?.trim() || 'https://api.brevo.com/v3').replace(/\/$/, '');
const sender = () => process.env.BREVO_SENDER_EMAIL?.trim();
const list = (v: string | undefined) => (v ?? '').split(',').map((e) => e.trim()).filter(Boolean);
/** Quote requests from the shop: info@flokefama.com. */
export const QUOTE_EMAIL = 'info@flokefama.com';
const salesRecipients = () => list(process.env.QUOTE_EMAIL_TO?.trim() || QUOTE_EMAIL);
/** Service requests (the Support page: faults, maintenance, installation, documents, demonstrations): support@flokefama.com. */
export const SUPPORT_EMAIL = 'support@flokefama.com';
const recipients = () => list(process.env.SERVICE_EMAIL_TO?.trim() || SUPPORT_EMAIL);
/** The inbox quotes go to now, as one address (the first, when several are set). */
export const quoteInbox = () => salesRecipients()[0]?.toLowerCase() ?? QUOTE_EMAIL;

export const supportEmailConfigured = () => Boolean(key() && sender());

type Extra = { to?: string[]; replyTo?: string; footer?: string; link?: { href: string; label: string } };

/** The icon beside each detail, from its label. */
const ICON: [RegExp, EmailIcon][] = [
  [/^(request)$/i, 'wrench'], [/reference/i, 'ref'], [/^items?$/i, 'package'], [/department/i, 'department'], [/needed|when|sent|date/i, 'calendar'],
  [/notes?|message|problem|details|error/i, 'note'], [/deliver|address|location|region|where/i, 'pin'], [/^name$|contact/i, 'user'],
  [/hospital|lab|facility/i, 'hospital'], [/phone/i, 'phone'], [/email/i, 'mail'], [/equipment|model|machine/i, 'package'],
  [/needs a look/i, 'alert'], [/orders?/i, 'cart'], [/texts?/i, 'sms'], [/errors?/i, 'bug'], [/engineers?|service/i, 'wrench'],
];
const iconFor = (label: string): EmailIcon => ICON.find(([re]) => re.test(label))?.[1] ?? 'info';

/** Emails one request: the fields as rows with icons (and as plain text), with the caller's phone as a tap-to-call link. */
export async function emailSupport(subject: string, fields: Record<string, string>, phone?: string, extra: Extra = {}) {
  if (!supportEmailConfigured()) return false;
  const footer = extra.footer ?? 'Sent from the Report a fault form on the Flokefama website.';
  const tel = phone ? phone.replace(/[^\d+]/g, '') : '';
  const [kind, about] = subject.includes(': ') ? [subject.slice(0, subject.indexOf(': ')), subject.slice(subject.indexOf(': ') + 2)] : [subject, ''];
  const { html, text } = renderEmail({
    subject,
    kicker: extra.replyTo ? 'From the shop on flokefama.com' : 'From flokefama.com',
    hero: kind.replace(/\s+[A-Z0-9]+-[A-Z0-9-]+$/, ''),
    title: about || undefined,
    button: extra.link ?? (tel ? { href: `tel:${tel}`, label: `Call ${fields.Phone ?? phone}` } : undefined),
    link: extra.replyTo ? { href: `mailto:${extra.replyTo}`, label: 'Reply by email' } : undefined,
    rows: Object.entries(fields).map(([k, v]) => ({
      icon: iconFor(k),
      label: k,
      value: v,
      ...(k === 'Phone' && tel ? { html: `<a href="tel:${escape(tel)}" style="color:#0a5a33">${escape(v)}</a>` } : {}),
    })),
    footer,
  });
  const res = await fetch(`${api()}/smtp/email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'api-key': key()! },
    body: JSON.stringify({
      sender: { name: 'Flokefama website', email: sender() },
      to: (extra.to ?? recipients()).map((email) => ({ email })),
      ...(extra.replyTo ? { replyTo: { email: extra.replyTo } } : {}),
      subject,
      htmlContent: html,
      textContent: text,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Brevo responded ${res.status}: ${(await res.text().catch(() => '')).slice(0, 200)}`);
  return true;
}

/** Sends a ready-made HTML email (the site's manager's site monitor emails, lib/owner/email.ts). False when email isn't set up. */
export async function sendHtmlEmail(mail: { to: string[]; subject: string; html: string; text: string; senderName?: string }) {
  if (!supportEmailConfigured() || !mail.to.length) return false;
  const res = await fetch(`${api()}/smtp/email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'api-key': key()! },
    body: JSON.stringify({ sender: { name: mail.senderName ?? 'Flokefama website', email: sender() }, to: mail.to.map((email) => ({ email })), subject: mail.subject, htmlContent: mail.html, textContent: mail.text }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Brevo responded ${res.status}: ${(await res.text().catch(() => '')).slice(0, 200)}`);
  return true;
}

/** A new shop order for the sales team; replies go to the hospital's contact. */
export const emailSales = (subject: string, fields: Record<string, string>, opts: { phone?: string; replyTo?: string; link?: Extra['link'] }) =>
  emailSupport(subject, fields, opts.phone, { to: salesRecipients(), replyTo: opts.replyTo, link: opts.link, footer: 'A quote request from the shop on the Flokefama website. Reply to this email to reach the hospital directly.' });

/**
 * A live check for the admin console (no email is sent): is the key accepted from this server, and is the sender
 * confirmed in Brevo? Returns the reason in plain words when something is wrong.
 */
export async function brevoStatus(): Promise<{ ok: boolean; detail: string }> {
  if (!key()) return { ok: false, detail: 'BREVO_API_KEY is not set on this deployment (add it in Vercel, then redeploy).' };
  if (!sender()) return { ok: false, detail: 'BREVO_SENDER_EMAIL is not set on this deployment (add it in Vercel, then redeploy).' };
  const get = (path: string) => fetch(`${api()}/${path}`, { headers: { Accept: 'application/json', 'api-key': key()! }, cache: 'no-store', signal: AbortSignal.timeout(8000) });
  try {
    const account = await get('account');
    if (!account.ok) {
      const message = ((await account.json().catch(() => ({}))) as { message?: string }).message ?? `error ${account.status}`;
      if (/ip address/i.test(message))
        return { ok: false, detail: `Brevo is blocking this server’s address. In Brevo → Security → Authorised IPs, turn off “blocking unknown IP addresses” (Vercel’s addresses change). Brevo said: ${message}` };
      return { ok: false, detail: `Brevo did not accept the API key: ${message}. Check BREVO_API_KEY (an API key, not an SMTP key).` };
    }
    const { senders = [] } = (await (await get('senders')).json().catch(() => ({}))) as { senders?: { email: string; active?: boolean }[] };
    const s = senders.find((x) => x.email.toLowerCase() === sender()!.toLowerCase());
    if (!s) return { ok: false, detail: `${sender()} is not a sender in Brevo. Add it in Brevo → Senders and click the link in the confirmation email.` };
    if (s.active === false) return { ok: false, detail: `${sender()} is not confirmed yet in Brevo. Click the link in Brevo’s confirmation email.` };
    return { ok: true, detail: `Connected. Support requests are emailed from ${sender()} to ${recipients().join(', ')}; new orders and demonstration requests to ${salesRecipients().join(', ')}.` };
  } catch {
    return { ok: false, detail: 'Brevo could not be reached from this server. Try again in a minute.' };
  }
}
