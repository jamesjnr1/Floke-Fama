import 'server-only';
import { ownerEmails } from '@/lib/owner/email';
import { sendHtmlEmail } from '@/lib/support-email';
import { renderEmail } from '@/lib/email-layout';

/**
 * An email to the site's manager each time something is published, unpublished or deleted in the Sanity Studio:
 * what changed, who changed it and when, with links to the item in the Studio and on the website. Sent from the
 * Sanity webhook (api/revalidate). Goes to STUDIO_NOTIFY_TO if set, else the site monitor's address
 * (MONITOR_REPORT_TO / OWNER_EMAIL). Never stops the website from refreshing.
 */
const PROJECT = 'wq2wc7i8';
const STUDIO = 'https://flokefama.com/studio';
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

type Doc = { _id?: string; _type?: string; title?: string; name?: string; slug?: { current?: string }; operation?: string; by?: string; docId?: string; docType?: string };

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
  // "Send for approval" in the Studio (studio/approval.tsx): someone's draft is waiting to be checked
  const requestId = d._type === 'approvalRequest' ? d._id : null;
  if (d._type === 'approvalRequest') {
    if (d.operation === 'delete' || !d.docId || !d.docType) return false;
    d = { ...d, _id: d.docId.replace(/^drafts\./, ''), _type: d.docType, title: d.title, approval: true } as Doc & { approval: boolean };
  }
  const approval = Boolean((d as { approval?: boolean }).approval);
  const kind = KIND[d._type!] ?? d._type!;
  const title = d.title || d.name || kind;
  const did = approval ? 'waiting for your approval' : d.operation === 'delete' ? 'deleted' : d.operation === 'create' ? 'added' : 'updated';
  const who = (await whoChanged(requestId ?? d._id!, d.by)) ?? 'Someone in the Studio';
  const when = new Date().toLocaleString('en-GB', { timeZone: 'Africa/Accra', dateStyle: 'medium', timeStyle: 'short' });
  const studio = `${STUDIO}/intent/edit/id=${encodeURIComponent(d._id!)};type=${encodeURIComponent(d._type!)}`;
  const page = `${SITE}${pageOf(d)}`;
  const subject = approval ? `Please check and approve: ${title}` : `Website ${did}: ${title}`;
  const verb = d.operation === 'delete' ? 'Deleted' : d.operation === 'create' ? 'Added' : 'Updated';
  const { html, text } = renderEmail({
    subject,
    kicker: approval ? 'Waiting for your approval' : `${kind} ${verb.toLowerCase()}`,
    hero: approval ? 'A change is waiting for you' : `The website was ${did}`,
    title,
    intro: approval
      ? `${who} sent a change for you to check. Nothing is live until you publish it.`
      : did === 'deleted'
        ? `${who} deleted this from the website.`
        : `${who} published this change. It is live on flokefama.com now.`,
    button: approval ? { href: studio, label: 'Check it and publish' } : did === 'deleted' ? { href: studio, label: 'Open in the Studio' } : { href: page, label: 'See it on the website' },
    link: approval || did === 'deleted' ? undefined : { href: studio, label: 'Open in the Studio' },
    rows: [
      { icon: 'section', label: 'Section', value: kind },
      { icon: approval ? 'approve' : did === 'deleted' ? 'delete' : did === 'added' ? 'add' : 'edit', label: 'Change', value: approval ? 'Waiting for your approval' : verb },
      { icon: 'user', label: approval ? 'Sent by' : 'By', value: who },
      { icon: 'clock', label: 'When', value: `${when} (Ghana time)` },
    ],
    footer: approval ? 'Sent by flokefama.com when someone sends a change for approval.' : 'Sent by flokefama.com each time something is published in the Sanity Studio.',
  });
  return sendHtmlEmail({ to, subject, html, text, senderName: 'Flokefama Studio' });
}
