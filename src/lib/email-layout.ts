import { siteUrl } from '@/lib/utils';

/**
 * One look for every email the site sends: a grey page, a white card with the green Flokefama header and a big
 * heading, short text, one button, then the details as rows with an icon beside each. Tables and inline styles, so
 * every mail app shows it the same. Icons are pictures in public/images/email (made by scripts/email-icons.mjs).
 */
export type EmailIcon =
  | 'approve' | 'alert' | 'ok' | 'edit' | 'add' | 'delete' | 'user' | 'users' | 'clock' | 'calendar' | 'section' | 'globe'
  | 'cart' | 'package' | 'wrench' | 'hospital' | 'phone' | 'mail' | 'pin' | 'ref' | 'note' | 'chart' | 'pages' | 'enquiry'
  | 'key' | 'sms' | 'bug' | 'department' | 'info' | 'eye' | 'send';

/** A detail: an icon, a small label and the value (plain text, or `html` when it has a link). */
export type EmailRow = { icon: EmailIcon; label: string; value: string; html?: string };
export type EmailTile = { icon: EmailIcon; label: string; value: string; note?: string };
export type EmailSection = { title: string; rows?: [string, string][]; lines?: string[]; empty?: string };

export interface EmailParts {
  subject: string;
  /** The small line above the big heading, in the green header. */
  kicker?: string;
  /** The big heading in the green header. */
  hero: string;
  title?: string;
  intro?: string;
  /** A box under the text: green (all fine) or red (something to look at). */
  notice?: { kind: 'ok' | 'alert'; text: string; items?: string[] };
  button?: { href: string; label: string };
  /** A second, quieter link beside the button. */
  link?: { href: string; label: string };
  rows?: EmailRow[];
  tiles?: EmailTile[];
  sections?: EmailSection[];
  /** Why this email was sent (small, at the bottom). */
  footer: string;
}

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const IMG = `${siteUrl}/images/email`;
const head = "Inter,'Helvetica Neue',Arial,sans-serif";
const body = "Arial,'Helvetica Neue',Helvetica,sans-serif";
const INK = '#16232a';
const TEXT = '#33444b';
const MUTED = '#6b7b80';
const GREEN = '#0a5a33';
const LINE = '#e6ece8';

const icon = (name: EmailIcon, size = 40) => `<img src="${IMG}/${name}.png" width="${size}" height="${size}" alt="" style="display:block;border:0">`;
const pad = (inner: string, top = 24) => `<tr><td style="padding:${top}px 40px 0">${inner}</td></tr>`;

export function renderEmail(m: EmailParts) {
  const parts: string[] = [];
  if (m.title) parts.push(pad(`<div style="font:700 24px/1.3 ${head};color:${INK};letter-spacing:-0.01em">${esc(m.title)}</div>`, 36));
  if (m.intro) parts.push(pad(`<div style="font:400 16px/1.65 ${body};color:${TEXT}">${esc(m.intro).replace(/\n/g, '<br>')}</div>`, m.title ? 10 : 36));
  if (m.notice) {
    const ok = m.notice.kind === 'ok';
    parts.push(
      pad(
        `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${ok ? '#eaf5ef' : '#fdecec'}"><tr><td width="44" valign="top" style="padding:14px 0 14px 16px">${icon(ok ? 'ok' : 'alert', 26)}</td><td valign="middle" style="padding:14px 16px 14px 12px"><div style="font:700 15px/1.5 ${body};color:${INK}">${esc(m.notice.text)}</div>${(m.notice.items ?? []).map((x) => `<div style="font:400 14px/1.6 ${body};color:${TEXT}">${esc(x)}</div>`).join('')}</td></tr></table>`,
        20,
      ),
    );
  }
  if (m.button || m.link) {
    parts.push(
      pad(
        `${m.button ? `<a href="${esc(m.button.href)}" style="display:inline-block;background:${GREEN};color:#ffffff;font:700 15px ${head};text-decoration:none;padding:14px 26px;border-radius:4px;margin:0 16px 8px 0">${esc(m.button.label)}</a>` : ''}${m.link ? `<a href="${esc(m.link.href)}" style="display:inline-block;font:700 15px ${head};color:${GREEN};text-decoration:underline;padding:14px 0;margin:0 0 8px">${esc(m.link.label)}</a>` : ''}`,
        24,
      ),
    );
  }
  if (m.rows?.length) {
    parts.push(
      pad(
        `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${m.rows
          .map(
            (r) =>
              `<tr><td width="44" valign="top" style="padding:16px 0 12px;border-top:1px solid ${LINE}">${icon(r.icon, 28)}</td><td valign="top" style="padding:12px 0 12px 4px;border-top:1px solid ${LINE}"><div style="font:400 13px/1.4 ${body};color:${MUTED}">${esc(r.label)}</div><div style="font:700 15px/1.55 ${body};color:${INK}">${r.html ?? esc(r.value).replace(/\n/g, '<br>')}</div></td></tr>`,
          )
          .join('')}</table>`,
        m.button ? 20 : 28,
      ),
    );
  }
  const tiles = m.tiles ?? [];
  if (tiles.length) {
    const rows: string[] = [];
    for (let i = 0; i < tiles.length; i += 3) {
      rows.push(
        `<tr>${[0, 1, 2]
          .map((j) => {
            const t = tiles[i + j];
            if (!t) return '<td width="33.33%" style="padding:6px"></td>';
            return `<td width="33.33%" valign="top" style="padding:6px"><div style="padding:14px 4px 6px">${icon(t.icon, 30)}<div style="font:700 26px/1.2 ${head};color:${GREEN};margin-top:12px">${esc(t.value)}</div><div style="font:700 13px/1.4 ${body};color:${INK};margin-top:2px">${esc(t.label)}</div>${t.note ? `<div style="font:400 12px/1.45 ${body};color:${MUTED};margin-top:2px">${esc(t.note)}</div>` : ''}</div></td>`;
          })
          .join('')}</tr>`,
      );
    }
    parts.push(`<tr><td style="padding:18px 34px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows.join('')}</table></td></tr>`);
  }
  for (const s of m.sections ?? []) {
    const inner = s.rows?.length
      ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${s.rows.map(([k, v]) => `<tr><td style="padding:9px 12px 9px 0;border-bottom:1px solid ${LINE};font:400 14px/1.5 ${body};color:${TEXT}">${esc(k)}</td><td align="right" valign="top" style="padding:9px 0;border-bottom:1px solid ${LINE};font:700 14px/1.5 ${body};color:${INK}">${esc(v)}</td></tr>`).join('')}</table>`
      : s.lines?.length
        ? s.lines.map((l) => `<div style="padding:9px 0;border-bottom:1px solid ${LINE};font:400 14px/1.5 ${body};color:${TEXT}">${esc(l)}</div>`).join('')
        : `<div style="padding:9px 0;font:400 14px/1.5 ${body};color:#8a989c">${esc(s.empty ?? 'None')}</div>`;
    parts.push(pad(`<div style="font:700 17px/1.3 ${head};color:${INK};margin-bottom:4px">${esc(s.title)}</div>${inner}`, 28));
  }

  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@600;700;800&display=swap" rel="stylesheet">
<title>${esc(m.subject)}</title></head><body style="margin:0;padding:0;background:#f1f3f2">
<div style="display:none;max-height:0;overflow:hidden">${esc(m.intro ?? m.title ?? m.hero)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f3f2"><tr><td align="center" style="padding:32px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:100%;background:#ffffff;border-radius:6px;overflow:hidden">
<tr><td background="${IMG}/header.jpg" bgcolor="#0a5a33" style="background:#0a5a33 url('${IMG}/header.jpg') center/cover no-repeat;padding:30px 40px 36px">
<img src="${siteUrl}/images/email-logo.png" width="158" height="34" alt="Flokefama" style="display:block;border:0">
${m.kicker ? `<div style="font:700 12px ${head};letter-spacing:0.14em;text-transform:uppercase;color:#bfe3cf;margin-top:44px">${esc(m.kicker)}</div>` : ''}
<div style="font:800 38px/1.12 ${head};color:#ffffff;letter-spacing:-0.02em;margin-top:${m.kicker ? 10 : 48}px">${esc(m.hero)}</div>
</td></tr>
${parts.join('\n')}
<tr><td style="padding:0 0 40px"></td></tr>
</table>
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:100%"><tr><td align="center" style="padding:26px 20px 8px">
<a href="https://www.linkedin.com/company/flokefama/" style="display:inline-block;margin:0 10px"><img src="${IMG}/linkedin.png" width="24" height="24" alt="LinkedIn" style="border:0"></a><a href="https://www.instagram.com/floke_fama/" style="display:inline-block;margin:0 10px"><img src="${IMG}/instagram.png" width="24" height="24" alt="Instagram" style="border:0"></a><a href="${siteUrl}" style="display:inline-block;margin:0 10px"><img src="${IMG}/web.png" width="24" height="24" alt="flokefama.com" style="border:0"></a>
</td></tr>
<tr><td align="center" style="padding:10px 20px 0;font:400 13px/1.6 ${body};color:#7b8a84">Flokefama Company Limited, Santa Maria, Accra, Ghana</td></tr>
<tr><td align="center" style="padding:4px 20px 0;font:400 12px/1.6 ${body};color:#9aa7a1">${esc(m.footer)}</td></tr>
</table></td></tr></table></body></html>`;

  const text = [
    m.hero,
    m.title ?? '',
    m.intro ?? '',
    ...(m.notice ? ['', m.notice.text, ...(m.notice.items ?? []).map((x) => `- ${x}`)] : []),
    ...(m.rows?.length ? ['', ...m.rows.map((r) => `${r.label}: ${r.value}`)] : []),
    ...(tiles.length ? ['', ...tiles.map((t) => `${t.label}: ${t.value}${t.note ? ` (${t.note})` : ''}`)] : []),
    ...(m.sections ?? []).flatMap((s) => ['', s.title, ...(s.rows?.map(([k, v]) => `  ${k}: ${v}`) ?? s.lines?.map((l) => `  ${l}`) ?? [`  ${s.empty ?? 'None'}`])]),
    '',
    ...(m.button ? [`${m.button.label}: ${m.button.href}`] : []),
    ...(m.link ? [`${m.link.label}: ${m.link.href}`] : []),
    '',
    m.footer,
  ]
    .filter((l, i, a) => !(l === '' && a[i - 1] === ''))
    .join('\n')
    .trim();
  return { html, text };
}
