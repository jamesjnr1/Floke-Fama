import { siteUrl } from '@/lib/utils';

/**
 * One look for every email the site sends (the daily statistics, quote and support requests, Studio changes and
 * approvals, alerts, staff accounts): a soft grey page, a white card with two sheets behind it, a Flokefama green
 * header (logo, a small line, a thin title) ending in a wave, then big figures, grey rows and a dark footer with the
 * status, our socials and contacts. Open Sans for text and Raleway Light for the big figures (mail apps without web
 * fonts fall back to Arial). Tables and inline styles, so every mail app shows it the same. Pictures are in
 * public/images/email; the daily email's wave is drawn from the week's visits (app/api/email/wave).
 */
export type EmailIcon =
  | 'approve' | 'alert' | 'ok' | 'edit' | 'add' | 'delete' | 'user' | 'users' | 'clock' | 'calendar' | 'section' | 'globe'
  | 'cart' | 'package' | 'wrench' | 'hospital' | 'phone' | 'mail' | 'pin' | 'ref' | 'note' | 'chart' | 'pages' | 'enquiry'
  | 'key' | 'sms' | 'bug' | 'department' | 'info' | 'eye' | 'send';

/** A detail: a small label and its value (plain text, or `html` when it has a link). `icon` is no longer drawn. */
export type EmailRow = { icon?: EmailIcon; label: string; value: string; html?: string };
/** A big figure. `change` is the line under it, e.g. ↓ 29% from the day before. */
export type EmailTile = { icon?: EmailIcon; label: string; value: string; note?: string; change?: { dir: 'up' | 'down' | 'same'; text: string } };
/** A table: a heading, the name of the figure column, and grey rows (a label, an optional second line, a figure). */
export type EmailListRow = { label: string; sub?: string; value?: string; href?: string };
export type EmailSection = { title: string; column?: string; rows?: ([string, string] | EmailListRow)[]; lines?: string[]; empty?: string };

export interface EmailParts {
  subject: string;
  /** The small line above the title, in the green header (e.g. the date). */
  kicker?: string;
  /** The thin title in the green header. */
  hero: string;
  title?: string;
  intro?: string;
  /** All fine (shown in the footer) or something to look at (shown at the top, in red). */
  notice?: { kind: 'ok' | 'alert'; text: string; items?: string[] };
  button?: { href: string; label: string };
  /** A second, quieter link under the button. */
  link?: { href: string; label: string };
  rows?: EmailRow[];
  tiles?: EmailTile[];
  sections?: EmailSection[];
  /** Why this email was sent (small, at the bottom). */
  footer: string;
}

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const IMG = `${siteUrl}/images/email`;
const SANS = "'Open Sans',Arial,Helvetica,sans-serif";
const THIN = "font-family:Raleway,'Helvetica Neue',Arial,sans-serif;font-weight:300;font-variant-numeric:lining-nums;font-feature-settings:'lnum' 1";
const GREEN = '#0a6a3c';

/**
 * The green header (logo, small line, title: a plain rectangle) is one picture made by app/api/email/wave: Gmail's dark mode on
 * phones recolours text and backgrounds (it turned the white title on green into dark grey on black) but not pictures.
 */
function headerUrl(m: EmailParts, phone = false) {
  const q = new URLSearchParams({ t: m.hero });
  // A narrower picture for phones, so its text is not shrunk to a few pixels
  if (phone) q.set('m', '1');
  if (m.kicker) q.set('k', m.kicker);
  return `${siteUrl}/api/email/wave?${q.toString().replace(/\+/g, '%20')}`;
}
const INK = '#333333';
const NUM = '#4a4a4a';
const GREY = '#8c8c8c';
const ROW = '#f4f4f4';
const LINE = '#eeeeee';
const label = (t: string, extra = '') => `font-family:${SANS};font-weight:700;font-size:11px;color:${GREY};text-transform:uppercase${extra ? `;${extra}` : ''}">${esc(t)}`;
const pad = (inner: string, top = 30, bottom = 0, cls = '') => `<tr><td class="pad${cls ? ` ${cls}` : ''}" style="padding:${top}px 60px ${bottom}px">${inner}</td></tr>`;

const changeLine = (c: NonNullable<EmailTile['change']>) => {
  const colour = c.dir === 'up' ? '#2fb380' : c.dir === 'down' ? '#e8505b' : GREY;
  const arrow = c.dir === 'up' ? '&#8593; ' : c.dir === 'down' ? '&#8595; ' : '';
  const [first, ...rest] = c.text.split(' ');
  return c.dir === 'same' ? esc(c.text) : `<span style="color:${colour}">${arrow}${esc(first)}</span> ${esc(rest.join(' '))}`;
};

/** The big figures, two to a row, with thin lines between them (as many rows as needed). */
function tilesHtml(tiles: EmailTile[]) {
  const rows: string[] = [];
  for (let i = 0; i < tiles.length; i += 2) {
    const first = i === 0;
    const last = i + 2 >= tiles.length;
    const cell = (t: EmailTile | undefined, right: boolean) => {
      if (!t) return `<td width="50%"></td>`;
      const border = `${right ? '' : `border-right:1px solid ${LINE};`}${last ? '' : `border-bottom:1px solid ${LINE};`}`;
      const under = t.change ? changeLine(t.change) : esc(t.note ?? '');
      return `<td width="50%" align="center" valign="top" class="${first ? 'tile-t' : 'tile-b'}" style="padding:${first ? 20 : 50}px 6px ${last ? 20 : 50}px;${border}">
<div style="${label(t.label)}</div>
<div class="big" style="${THIN};font-size:62px;line-height:1.15;color:${NUM};letter-spacing:-0.04em;margin-top:4px">${esc(t.value)}</div>
${under ? `<div class="note" style="font-family:${SANS};font-weight:700;font-size:11px;line-height:1.5;color:${GREY};text-transform:uppercase;margin-top:6px">${under}</div>` : ''}</td>`;
    };
    rows.push(`<tr>${cell(tiles[i], false)}${cell(tiles[i + 1], true)}</tr>`);
  }
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows.join('')}</table>`;
}

/** One grey row: the text on the left, the figure in its own cell on the right (when there is one). */
function greyRow(r: EmailListRow, lastRow: boolean) {
  const text = `<div class="rt" style="font-family:${SANS};font-size:13px;line-height:1.5;color:${INK}">${esc(r.label)}</div>${r.sub ? `<div class="rs" style="font-family:${SANS};font-size:12px;line-height:1.5;color:${GREY};margin-top:3px">${esc(r.sub)}</div>` : ''}`;
  const left = r.href ? `<a href="${esc(r.href)}" style="text-decoration:none;color:${INK}">${text}</a>` : text;
  const hasValue = r.value !== undefined && r.value !== '';
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="${lastRow ? '' : 'gap'}" style="margin-bottom:${lastRow ? 0 : 10}px"><tr>
<td class="cell" style="background:${ROW};border-radius:${hasValue ? '5px 0 0 5px' : '5px'};padding:17px 19px">${left}</td>
${hasValue ? `<td width="2" style="background:#ffffff"></td><td width="70" align="center" class="fig" style="background:${ROW};border-radius:0 5px 5px 0;${THIN};font-size:20px;color:${NUM}">${esc(r.value!)}</td>` : ''}
</tr></table>`;
}

function sectionHtml(s: EmailSection) {
  const rows: EmailListRow[] = (s.rows ?? []).map((r) => (Array.isArray(r) ? { label: r[0], value: r[1] } : r));
  const lines: EmailListRow[] = rows.length ? rows : (s.lines ?? []).map((l) => ({ label: l }));
  const body = lines.length ? lines.map((r, i) => greyRow(r, i === lines.length - 1)).join('') : greyRow({ label: s.empty ?? 'None' }, true);
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td style="padding:0 19px 12px;${label(s.title)}</td>
${s.column && lines.length ? `<td width="70" align="center" class="fig" style="padding:0 0 12px;${label(s.column)}</td>` : ''}
</tr></table>${body}`;
}

export function renderEmail(m: EmailParts) {
  const parts: string[] = [];
  const alert = m.notice?.kind === 'alert' ? m.notice : null;
  if (alert) {
    parts.push(
      pad(
        `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td class="alert" style="background:#fdecec;border-radius:5px;padding:17px 19px"><div style="font-family:${SANS};font-weight:700;font-size:14px;color:#c62a33">&#9888;&nbsp; ${esc(alert.text)}</div>${(alert.items ?? []).map((x) => `<div style="font-family:${SANS};font-size:13px;line-height:1.6;color:${INK};margin-top:4px">${esc(x)}</div>`).join('')}</td></tr></table>`,
        30,
      ),
    );
  }
  if (m.title) parts.push(pad(`<div style="font-family:${SANS};font-weight:600;font-size:20px;line-height:1.35;color:${INK}">${esc(m.title)}</div>`, 34));
  if (m.intro) parts.push(pad(`<div style="font-family:${SANS};font-size:14px;line-height:1.7;color:#555555">${esc(m.intro).replace(/\n/g, '<br>')}</div>`, m.title ? 10 : 34));
  if (m.button || m.link) {
    parts.push(
      pad(
        `${m.button ? `<a href="${esc(m.button.href)}" style="display:inline-block;background:${GREEN};color:#ffffff;font-family:${SANS};font-weight:700;font-size:14px;text-decoration:none;padding:13px 24px;border-radius:4px">${esc(m.button.label)}</a>` : ''}${m.link ? `<div style="margin-top:${m.button ? 14 : 0}px"><a href="${esc(m.link.href)}" style="font-family:${SANS};font-weight:700;font-size:13px;color:${GREEN};text-decoration:none">${esc(m.link.label)} &#8250;</a></div>` : ''}`,
        22,
      ),
    );
  }
  if (m.tiles?.length) parts.push(pad(tilesHtml(m.tiles), 26));
  if (m.rows?.length) {
    parts.push(
      pad(
        m.rows
          .map(
            (r, i) =>
              `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:${i === m.rows!.length - 1 ? 0 : 10}px"><tr><td style="background:${ROW};border-radius:5px;padding:14px 19px"><div style="${label(r.label)}</div><div style="font-family:${SANS};font-size:14px;line-height:1.55;color:${INK};margin-top:3px">${r.html ?? esc(r.value).replace(/\n/g, '<br>')}</div></td></tr></table>`,
          )
          .join(''),
        28,
      ),
    );
  }
  const sections = m.sections ?? [];
  if (sections.length) {
    if (m.tiles?.length) parts.push(`<tr><td style="padding:46px 40px 0;line-height:0"><div style="height:14px;background:radial-gradient(ellipse at top,rgba(0,0,0,.06) 0%,rgba(0,0,0,0) 70%)"></div></td></tr>`);
    sections.forEach((s, i) => parts.push(pad(sectionHtml(s), i === 0 ? (m.tiles?.length ? 26 : 30) : 30, 0, i === 0 ? '' : 'sec')));
  }

  const ok = m.notice?.kind === 'ok' ? m.notice.text : null;
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light">
<link href="https://fonts.googleapis.com/css2?family=Open+Sans:wght@400;600;700&family=Raleway:wght@300&display=swap" rel="stylesheet">
<style>@media (max-width:600px){ .outer{padding:0!important} .big{font-size:54px!important} .pad{padding-left:24px!important;padding-right:24px!important} .sec{padding-top:40px!important} .cell{padding:20px 18px!important} .rt{font-size:14px!important;line-height:1.55!important} .rs{font-size:12.5px!important;line-height:1.6!important} .fig{width:56px!important} .gap{margin-bottom:12px!important} .tile-t{padding:24px 8px 40px!important} .tile-b{padding:40px 8px 24px!important} .note{margin-top:10px!important;line-height:1.6!important} .ft{padding:38px 26px 34px!important} .ft div{line-height:1.85!important} .sheets{display:none!important} .alert{padding:20px 20px!important} .hd-d{display:none!important} .hd-m{display:block!important;max-height:none!important;overflow:visible!important} }</style>
<title>${esc(m.subject)}</title></head><body style="margin:0;padding:0;background:#f3f1f0">
<div style="display:none;max-height:0;overflow:hidden">${esc(m.intro ?? m.title ?? m.hero)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f1f0"><tr><td align="center" class="outer" style="padding:40px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="sheets" style="max-width:580px"><tr><td style="padding:0 16px;line-height:0"><div style="height:6px;background:#06432a"></div></td></tr><tr><td style="padding:0 8px;line-height:0"><div style="height:6px;background:#085534"></div></td></tr></table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;max-width:580px;background:#ffffff">
<tr><td align="center" style="background:${GREEN};padding:0;line-height:0"><img class="hd-d" src="${esc(headerUrl(m))}" width="580" alt="${esc(['Flokefama', m.kicker, m.hero].filter(Boolean).join(' · '))}" style="display:block;border:0;width:100%;height:auto;color:#ffffff;font-family:${SANS};font-size:16px;line-height:1.4"><div class="hd-m" style="display:none;max-height:0;overflow:hidden;mso-hide:all"><img src="${esc(headerUrl(m, true))}" width="580" alt="${esc(['Flokefama', m.kicker, m.hero].filter(Boolean).join(' · '))}" style="display:block;border:0;width:100%;height:auto;color:#ffffff;font-family:${SANS};font-size:16px;line-height:1.4"></div></td></tr>
${parts.join('\n')}
<tr><td style="padding:0 0 56px"></td></tr>
<tr><td align="center" class="ft" style="background:#4b4846;padding:30px 24px 28px">
<div style="font-family:${SANS};font-size:13px;line-height:1.6;color:#ffffff">${ok ? `&#10003;&nbsp; ${esc(ok)} ` : ''}<a href="${siteUrl}/admin" style="color:#ef5a5f;font-weight:700;text-decoration:none">Open the admin console</a></div>
<div style="margin-top:18px"><a href="https://www.linkedin.com/company/flokefama/" style="display:inline-block;margin:0 9px"><img src="${IMG}/linkedin-light.png" width="22" height="22" alt="LinkedIn" style="display:block;border:0"></a><a href="https://www.instagram.com/floke_fama/" style="display:inline-block;margin:0 9px"><img src="${IMG}/instagram-light.png" width="22" height="22" alt="Instagram" style="display:block;border:0"></a><a href="${siteUrl}" style="display:inline-block;margin:0 9px"><img src="${IMG}/web-light.png" width="22" height="22" alt="flokefama.com" style="display:block;border:0"></a></div>
<div style="font-family:${SANS};font-size:12px;line-height:1.7;color:#e2dedb;margin-top:16px">Flokefama Company Limited · Santa Maria, Accra, Ghana<br>+233 53 339 2863 · <a href="mailto:info@flokefama.com" style="color:#e2dedb;text-decoration:none">info@flokefama.com</a> · <a href="${siteUrl}" style="color:#e2dedb;text-decoration:none">flokefama.com</a></div>
<div style="font-family:${SANS};font-size:11px;line-height:1.6;color:#c4bfbb;margin-top:12px">${esc(m.footer)}</div>
</td></tr>
</table></td></tr></table></body></html>`;

  const text = [
    m.hero,
    m.kicker ?? '',
    ...(alert ? ['', alert.text, ...(alert.items ?? []).map((x) => `- ${x}`)] : []),
    m.title ?? '',
    m.intro ?? '',
    ...(m.tiles?.length ? ['', ...m.tiles.map((t) => `${t.label}: ${t.value}${t.change ? ` (${t.change.text})` : t.note ? ` (${t.note})` : ''}`)] : []),
    ...(m.rows?.length ? ['', ...m.rows.map((r) => `${r.label}: ${r.value}`)] : []),
    ...sections.flatMap((s) => {
      const rows = (s.rows ?? []).map((r) => (Array.isArray(r) ? { label: r[0], value: r[1] } : r)) as EmailListRow[];
      const lines = rows.length ? rows.map((r) => `  ${r.label}${r.sub ? ` (${r.sub})` : ''}${r.value ? `: ${r.value}` : ''}`) : (s.lines ?? []).map((l) => `  ${l}`);
      return ['', s.title, ...(lines.length ? lines : [`  ${s.empty ?? 'None'}`])];
    }),
    '',
    ...(m.button ? [`${m.button.label}: ${m.button.href}`] : []),
    ...(m.link ? [`${m.link.label}: ${m.link.href}`] : []),
    ...(ok ? ['', ok] : []),
    '',
    m.footer,
  ]
    .filter((l, i, a) => !(l === '' && a[i - 1] === ''))
    .join('\n')
    .trim();
  return { html, text };
}
