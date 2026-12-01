import 'server-only';
import { sendHtmlEmail, supportEmailConfigured } from '@/lib/support-email';
import { siteUrl } from '@/lib/utils';
import { renderEmail, type EmailIcon, type EmailSection } from '@/lib/email-layout';

/**
 * The emails to the site's manager (the 9:00 daily report and the alert when something breaks) (MONITOR_REPORT_TO, set in Vercel; several addresses separated by commas): the
 * morning report and the alert when something breaks. Once MONITOR_REPORT_TO is set these go to the site's manager alone, in the
 * dashboard's own design, and the admin console's plain versions stop. Without it, nothing changes for the admins.
 */
export const ownerEmails = () =>
  (process.env.MONITOR_REPORT_TO ?? process.env.OWNER_EMAIL ?? '')
    .split(',')
    .map((e) => e.trim())
    .filter((e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e));

export const ownerMailOn = () => ownerEmails().length > 0 && supportEmailConfigured();

export type Tile = { label: string; value: string; note?: string; icon?: EmailIcon };
export type Section = EmailSection;
export interface OwnerMail {
  subject: string;
  /** The small line above the heading, e.g. the date. */
  kicker: string;
  heading: string;
  intro: string;
  /** A green ('ok') or red ('alert') box: all working, or what to look at. */
  status?: { kind: 'ok' | 'alert'; text: string; items?: string[] };
  tiles?: Tile[];
  sections?: Section[];
  footer: string;
}

/** The email as HTML and as plain text, in the site's email layout (lib/email-layout.ts). */
export const renderOwnerMail = (m: OwnerMail) =>
  renderEmail({
    subject: m.subject,
    kicker: m.kicker,
    hero: m.heading,
    intro: m.intro,
    notice: m.status,
    button: { href: siteUrl, label: 'Open flokefama.com' },
    tiles: m.tiles?.map((t) => ({ ...t, icon: t.icon ?? 'chart' })),
    sections: m.sections,
    footer: m.footer,
  });

/** Sends one of the site monitor's emails to the site's manager. False when MONITOR_REPORT_TO or email isn't set up. */
export async function sendOwnerMail(m: OwnerMail) {
  if (!ownerMailOn()) return false;
  return sendHtmlEmail({ to: ownerEmails(), subject: m.subject, senderName: 'Flokefama Daily report', ...renderOwnerMail(m) });
}
