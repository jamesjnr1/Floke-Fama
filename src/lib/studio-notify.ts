import 'server-only';
import { ownerEmails } from '@/lib/owner/email';
import { sendHtmlEmail } from '@/lib/support-email';

/**
 * An email to the site's manager each time something is published, unpublished or deleted in the Sanity Studio:
 * what changed, who changed it and when, with links to the item in the Studio and on the website. Sent from the
 * Sanity webhook (api/revalidate). Goes to STUDIO_NOTIFY_TO if set, else the site monitor's address
 * (MONITOR_REPORT_TO / OWNER_EMAIL). Never stops the website from refreshing.
 */
const PROJECT = 'wq2wc7i8';
const STUDIO = 'https://flokefama.sanity.studio';
const SITE = 'https://flokefama.com';

const KIND: Record<string, string> = {
  product: 'Product',
  category: 'Product category',
  article: 'News story',
  event: 'Event',
  metric: 'Home page figure',
  siteContent: 'Website text & settings',
  csrPage: 'CSR page',
};

const recipients = () =>
  (process.env.STUDIO_NOTIFY_TO?.trim() ? process.env.STUDIO_NOTIFY_TO.split(',').map((e) => e.trim()).filter(Boolean) : ownerEmails());

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

type Doc = { _id?: string; _type?: string; title?: string; name?: string; slug?: { current?: string }; operation?: string; by?: string };

function pageOf(d: Doc) {
  const slug = d.slug?.current;
  switch (d._type) {
    case 'product':
      return slug ? `/products/${slug}` : '/products';
    case 'category':
      return '/products';
    case 'article':
      return slug ? `/news/${slug}` : '/events';
    case 'event':
      return slug ? `/events/${slug}` : '/events';
    case 'csrPage':
      return '/csr';
    default:
      return '/';
  }
}

/** The name of the person behind the latest change to this document (needs SANITY_API_READ_TOKEN); null if unknown. */
async function whoChanged(id: string, by?: string): Promise<string | null> {
  const token = process.env.SANITY_API_READ_TOKEN?.trim();
  if (!token) return null;
  const headers = { Authorization: `Bearer ${token}` };
  try {
    let author = by;
    if (!author) {
      const res = await fetch(`https://${PROJECT}.api.sanity.io/v2025-01-01/data/history/production/transactions/${encodeURIComponent(id)}?reverse=true&limit=1&excludeContent=true`, { headers, cache: 'no-store', signal: AbortSignal.timeout(5000) });
      if (res.ok) author = /"author":"([^"]+)"/.exec(await res.text())?.[1];
    }
    if (!author) return null;
    const user = await fetch(`https://api.sanity.io/v2021-06-07/projects/${PROJECT}/users/${encodeURIComponent(author)}`, { headers, cache: 'no-store', signal: AbortSignal.timeout(5000) });
    if (!user.ok) return null;
    const u = (await user.json()) as { displayName?: string; email?: string };
    return [u.displayName, u.email && `(${u.email})`].filter(Boolean).join(' ') || null;
  } catch {
    return null;
  }
}

export async function notifyStudioChange(body: string) {
  const to = recipients();
  if (!to.length) return false;
  let d: Doc;
  try {
    d = JSON.parse(body) as Doc;
  } catch {
    return false;
  }
  if (!d._id || !d._type || d._id.startsWith('drafts.')) return false;
  const kind = KIND[d._type] ?? d._type;
  const title = d.title || d.name || kind;
  const did = d.operation === 'delete' ? 'deleted' : d.operation === 'create' ? 'added' : 'updated';
  const who = (await whoChanged(d._id, d.by)) ?? 'Someone in the Studio';
  const when = new Date().toLocaleString('en-GB', { timeZone: 'Africa/Accra', dateStyle: 'medium', timeStyle: 'short' });
  const studio = `${STUDIO}/intent/edit/id=${encodeURIComponent(d._id)};type=${encodeURIComponent(d._type)}`;
  const page = `${SITE}${pageOf(d)}`;
  const subject = `Website ${did}: ${title}`;
  const rows: [string, string][] = [
    ['What', title === kind ? kind : `${kind}: ${title}`],
    ['Change', did[0].toUpperCase() + did.slice(1)],
    ['By', who],
    ['When', `${when} (Ghana time)`],
  ];
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#16232a"><p style="margin:0 0 12px;font-size:17px;font-weight:bold;color:#0a5a33">${escape(subject)}</p><table style="border-collapse:collapse">${rows
    .map(([k, v]) => `<tr><td style="padding:6px 16px 6px 0;color:#5b6b66">${k}</td><td style="padding:6px 0">${escape(v)}</td></tr>`)
    .join('')}</table><p style="margin:20px 0 0">${
    did === 'deleted' ? '' : `<a href="${page}" style="display:inline-block;background:#0a5a33;color:#fff;padding:10px 18px;text-decoration:none;font-weight:bold;margin-right:8px">See it on the website</a>`
  }<a href="${studio}" style="display:inline-block;border:1px solid #0a5a33;color:#0a5a33;padding:9px 17px;text-decoration:none;font-weight:bold">Open in the Studio</a></p><p style="margin-top:20px;color:#5b6b66;font-size:13px">Sent by the Flokefama website each time something is published in the Sanity Studio.</p></div>`;
  const text = `${subject}\n\n${rows.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\n${did === 'deleted' ? '' : `Website: ${page}\n`}Studio: ${studio}`;
  return sendHtmlEmail({ to, subject, html, text, senderName: 'Flokefama Studio' });
}
