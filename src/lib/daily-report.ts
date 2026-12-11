import 'server-only';
import { loadAdminData } from '@/lib/admin/data';
import { monitorRecipients } from '@/lib/monitor';
import { emailSupport, supportEmailConfigured } from '@/lib/support-email';
import { smsStatus as smsGatewayStatus } from '@/lib/sms';
import { siteUrl } from '@/lib/utils';
import { ownerMailOn, sendOwnerMail, type OwnerMail, type Tile } from '@/lib/owner/email';
import { departmentLabel } from '@/lib/order-needs';
import { daySummaries } from '@/lib/pulse/server';
import type { DaySummary } from '@/lib/pulse/types';
import type { AdminData } from '@/lib/admin/data';

/**
 * The morning report (sent by the 9:00 job): what happened on the site in the last 24 hours, whether anything is
 * wrong, and the SMS balance, to MONITOR_EMAIL_TO (or the ADMIN_EMAILS). Returns what it sent, for the job's answer.
 */
export async function sendDailyReport(now = Date.now()) {
  // With MONITOR_REPORT_TO set the report is the site's manager's alone (lib/owner/email.ts); the admins' plain one stops
  const owner = ownerMailOn();
  const to = monitorRecipients();
  if (!owner && (!to.length || !supportEmailConfigured())) return { sent: false, reason: 'no recipients or email not set up' };
  const data = await loadAdminData();
  const since = (iso?: string) => Boolean(iso) && now - Date.parse(iso!) < 864e5;
  const hospitals = data.accounts.filter((a) => a.role === 'client' && since(a.createdAt));
  const engineers = data.accounts.filter((a) => a.role === 'engineer' && since(a.createdAt));
  const orders = data.orders.filter((o) => since(o.placedAt));
  const requests = data.supportRequests.filter((r) => since(r.at));
  const opened = data.desk.tickets.filter((t) => since(t.openedAt));
  const resolved = data.desk.tickets.filter((t) => since(t.resolvedAt));
  const waiting = data.desk.tickets.filter((t) => t.status === 'new');
  const texts = data.sms.filter((m) => since(m.at) && m.status !== 'sending');
  const failed = texts.filter((m) => m.status === 'failed');
  const errors = data.errors.filter((e) => since(e.lastAt));
  const down = data.tables.filter((t) => !t.ok);
  const sms = await smsGatewayStatus().catch(() => null);
  const problems = [
    ...down.map((t) => `Database: ${t.label} not answering`),
    ...(failed.length ? [`${failed.length} text${failed.length === 1 ? '' : 's'} not sent`] : []),
    ...(sms && !sms.ok ? [`SMS: ${sms.detail}`] : []),
    ...(errors.length ? [`${errors.length} kind${errors.length === 1 ? '' : 's'} of error`] : []),
  ];
  const list = (xs: string[]) => (xs.length ? xs.slice(0, 8).join('\n') + (xs.length > 8 ? `\n…and ${xs.length - 8} more` : '') : 'None');
  const day = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Accra' }).format(new Date(now));
  if (owner) {
    // The site's own visit records (components/pulse.tsx): the 7 days before today, yesterday last
    const week = (await daySummaries(8, now).catch(() => [])).slice(0, 7);
    const ordersBefore = data.orders.filter((o) => now - Date.parse(o.placedAt) >= 864e5 && now - Date.parse(o.placedAt) < 2 * 864e5);
    await sendOwnerMail(dailyMail({ day, week, orders, ordersBefore, requests, hospitals, problems, textsSent: texts.length - failed.length, textsFailed: failed.length, jobsOpened: opened.length, jobsWaiting: waiting.length }));
    return { sent: true, to: 'manager', problems: problems.length };
  }
  await emailSupport(
    `Flokefama website, ${day}: ${problems.length ? `${problems.length} thing${problems.length === 1 ? '' : 's'} to look at` : 'all working'}`,
    {
      'Needs a look': problems.length ? problems.join('\n') : 'Nothing. Everything is working.',
      'New hospitals': list(hospitals.map((a) => `${a.organisation || a.name}`)),
      'New engineers': list(engineers.map((a) => a.name)),
      Orders: list(orders.map((o) => `${o.reference}: ${o.contact?.organisation || o.account} (${o.items.reduce((n, i) => n + i.qty, 0)} items)`)),
      'Support page requests': list(requests.map((r) => `${r.type}: ${r.facility || r.name}`)),
      'Service jobs': `${opened.length} opened, ${resolved.length} resolved, ${waiting.length} waiting for an engineer`,
      Texts: `${texts.length - failed.length} sent${failed.length ? `, ${failed.length} not sent` : ''}${sms?.ok ? ` · ${sms.detail}` : ''}`,
      Errors: list(errors.map((e) => `${e.area} ${e.path}: ${e.message}${e.count > 1 ? ` (${e.count}×)` : ''}`)),
    },
    undefined,
    { to, link: { href: `${siteUrl}/admin?tab=health`, label: 'Open Site health' }, footer: 'The Flokefama website’s morning report: the last 24 hours. Visitor numbers are in Vercel → Analytics.' },
  );
  return { sent: true, problems: problems.length };
}

type Order = AdminData['orders'][number];
export interface DailyInput {
  /** e.g. Thursday 3 December */
  day: string;
  /** The 7 days before today, oldest first (yesterday last). */
  week: DaySummary[];
  /** Quote requests in the last 24 hours, and in the 24 hours before. */
  orders: Order[];
  ordersBefore: Order[];
  requests: AdminData['supportRequests'];
  hospitals: AdminData['accounts'];
  problems: string[];
  textsSent: number;
  textsFailed: number;
  jobsOpened: number;
  jobsWaiting: number;
}

/** The 9:00 email to the site's manager (Daily Statistics), from the day's figures. */
export function dailyMail({ day, week, orders, ordersBefore, requests, hospitals, problems, textsSent, textsFailed, jobsOpened, jobsWaiting }: DailyInput): OwnerMail {
  const y = week[week.length - 1];
  const before = week[week.length - 2];
  const n = (x: number) => x.toLocaleString('en-GB');
  const change = (now_: number, then: number | undefined): Tile['change'] => {
    if (then === undefined) return undefined;
    if (now_ === then) return { dir: 'same', text: 'Same as the day before' };
    const dir = now_ > then ? 'up' : 'down';
    return then === 0 ? { dir, text: `${n(Math.abs(now_ - then))} from the day before` } : { dir, text: `${Math.round((Math.abs(now_ - then) / then) * 100)}% from the day before` };
  };
  const time = (iso: string) => new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Accra' }).format(new Date(iso));
  const PAGE: Record<string, string> = { '/': 'Home', '/products': 'Shop', '/support': 'Support', '/checkout': 'Request a quote', '/services': 'Services', '/about': 'About', '/csr': 'CSR', '/events': 'Events', '/awards': 'Awards', '/quote': 'Quote list' };
  const pageName = (path: string, t?: string) => PAGE[path] ?? (t ? t.split(/\s[|·–-]\s/)[0].trim() : path);
  const sourceName = (s: string) => (/^direct/i.test(s) ? 'Typed or saved' : s.replace(/^Campaign:\s*/i, ''));
  const quoteRows = orders.map((o) => {
    const o2 = o as typeof o & { needs?: { department?: string }; region?: string };
    const count = o.items.reduce((k, i) => k + i.qty, 0);
    const first = o.items[0]?.name ?? 'Items';
    return {
      label: `${o.contact?.organisation || o.account} · ${first}${o.items.length > 1 ? ` and ${o.items.length - 1} more` : ''}`,
      sub: [o.reference, departmentLabel(o2.needs?.department), o2.region, time(o.placedAt)].filter(Boolean).join(' · '),
      value: n(count),
      href: `${siteUrl}/admin?tab=quotes`,
    };
  });
  const waveValues = week.map((d) => d.visits);
  return {
      subject: `Flokefama daily statistics, ${day}: ${orders.length ? `${orders.length} quote request${orders.length === 1 ? '' : 's'}` : 'no quote requests'} · ${problems.length ? `${problems.length} thing${problems.length === 1 ? '' : 's'} to look at` : 'all working'}`,
      kicker: day,
      heading: 'Daily Statistics',
      status: problems.length ? { kind: 'alert', text: `${problems.length} thing${problems.length === 1 ? '' : 's'} to look at`, items: problems } : { kind: 'ok', text: 'Everything on the website is working.' },
      wave: waveValues.some((v) => v > 0) ? `${siteUrl}/api/email/wave?v=${waveValues.join(',')}` : undefined,
      tiles: [
        { label: 'Visits', value: n(y?.visits ?? 0), change: change(y?.visits ?? 0, before?.visits) },
        { label: 'Pages opened', value: n(y?.views ?? 0), change: change(y?.views ?? 0, before?.views) },
        { label: 'People', value: n(y?.visitors ?? 0), note: y ? `${n(y.newVisitors)} of them new` : undefined },
        { label: 'Quote requests', value: n(orders.length), change: change(orders.length, ordersBefore.length) },
      ],
      sections: [
        { title: 'Quote requests', column: 'Items', rows: quoteRows, empty: 'No quote requests in the last 24 hours.' },
        ...(requests.length ? [{ title: 'Service requests', rows: requests.slice(0, 8).map((r) => ({ label: `${r.facility || r.name} · ${r.type}`, href: `${siteUrl}/admin` })) }] : []),
        ...(hospitals.length ? [{ title: 'New hospital accounts', rows: hospitals.slice(0, 8).map((h) => ({ label: h.organisation || h.name })) }] : []),
        { title: 'Most opened pages', column: 'Views', rows: y ? Object.entries(y.pages).sort((a, b) => b[1].v - a[1].v).slice(0, 5).map(([path, r]) => ({ label: pageName(path, r.t), value: n(r.v) })) : [], empty: 'No visits recorded yesterday.' },
        { title: 'Where visitors came from', column: 'Visits', rows: y ? Object.entries(y.sources).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => ({ label: sourceName(k), value: n(v) })) : [], empty: 'No visits recorded yesterday.' },
      ],
      footer: `Sent to you alone at 9:00 each day. It covers the last 24 hours (Ghana time). Texts sent: ${n(textsSent)}${textsFailed ? `, ${textsFailed} not sent` : ''}. Service jobs: ${jobsOpened} opened, ${jobsWaiting} waiting.`,
    };
}
