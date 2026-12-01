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
    ...(title === kind ? [] : ([['Section', kind]] as [string, string][])),
    ['Change', did[0].toUpperCase() + did.slice(1)],
    ['By', who],
    ['When', `${when} (Ghana time)`],
  ];
  const font = "font-family:Poppins,'Segoe UI',Arial,sans-serif";
  const html = `<div style="margin:0;padding:24px 12px;background:#f2f5f3;${font}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;border-collapse:collapse;background:#ffffff">
<tr><td style="background:#0a5a33;padding:22px 28px"><img src="${SITE}/images/email-logo.png" width="186" height="40" alt="Flokefama" style="display:block;border:0"></td></tr>
<tr><td style="padding:28px 28px 8px">
<p style="margin:0 0 4px;font-size:12px;font-weight:bold;letter-spacing:1.5px;text-transform:uppercase;color:#ED1C24">Website ${did}</p>
<p style="margin:0 0 20px;font-size:22px;line-height:1.3;font-weight:bold;color:#16232a">${escape(title)}</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="border-collapse:collapse;width:100%;font-size:15px">${rows
    .map(([k, v]) => `<tr><td style="padding:10px 16px 10px 0;border-top:1px solid #e6ece8;color:#6b7a73;width:90px;vertical-align:top">${k}</td><td style="padding:10px 0;border-top:1px solid #e6ece8;color:#16232a">${escape(v)}</td></tr>`)
    .join('')}</table>
<p style="margin:24px 0 0">${
    did === 'deleted' ? '' : `<a href="${page}" style="display:inline-block;background:#0a5a33;color:#ffffff;padding:12px 20px;text-decoration:none;font-weight:bold;font-size:14px;margin:0 8px 8px 0">See it on the website</a>`
  }<a href="${studio}" style="display:inline-block;border:1px solid #0a5a33;color:#0a5a33;padding:11px 19px;text-decoration:none;font-weight:bold;font-size:14px;margin:0 0 8px">Open in the Studio</a></p>
</td></tr>
<tr><td style="padding:16px 28px 22px;color:#8a968f;font-size:12px">Sent by flokefama.com each time something is published in the Sanity Studio.</td></tr>
</table></div>`;
  const text = `${subject}\n\n${rows.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\n${did === 'deleted' ? '' : `Website: ${page}\n`}Studio: ${studio}`;
  return sendHtmlEmail({ to, subject, html, text, senderName: 'Flokefama Studio' });
}
