// Makes the icons and the green header picture used in the site's emails (public/images/email/).
// Run: node scripts/email-icons.mjs. Pictures, not SVG, because most mail apps don't show SVG.
import { mkdirSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import sharp from 'sharp';
import * as L from 'lucide-react';

const OUT = 'public/images/email';
mkdirSync(OUT, { recursive: true });
const GREEN = '#0a5a33';
const RED = '#ED1C24';

const ICONS = {
  approve: 'ShieldCheck', alert: 'TriangleAlert', ok: 'CircleCheck', edit: 'FilePenLine', add: 'FilePlus2', delete: 'Trash2',
  user: 'UserRound', users: 'UsersRound', clock: 'Clock3', calendar: 'CalendarDays', section: 'LayoutList', globe: 'Globe',
  cart: 'ShoppingCart', package: 'Package', wrench: 'Wrench', hospital: 'Hospital', phone: 'Phone', mail: 'Mail',
  pin: 'MapPin', ref: 'Hash', note: 'MessageSquareText', chart: 'ChartColumn', pages: 'FileText', enquiry: 'MessagesSquare',
  key: 'KeyRound', sms: 'Smartphone', bug: 'Bug', department: 'Building2', info: 'Info', eye: 'Eye', send: 'Send',
};

// Just the icon: no box around it
const tile = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><g transform="translate(6 6) scale(3.5)">${inner}</g></svg>`;

for (const [name, comp] of Object.entries(ICONS)) {
  const C = L[comp];
  if (!C) throw new Error(`no icon ${comp}`);
  const svg = renderToStaticMarkup(createElement(C, { size: 24, strokeWidth: 1.5, color: 'currentColor' })).replace(/^<svg[^>]*>|<\/svg>$/g, '');
  const colour = name === 'alert' || name === 'delete' || name === 'bug' ? RED : GREEN;
  await sharp(Buffer.from(tile(`<g fill="none" stroke="${colour}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${svg}</g>`, colour))).png({ compressionLevel: 9 }).toFile(`${OUT}/${name}.png`);
}

// Social icons for the footer (grey, plain)
const social = {
  instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="0.6" fill="#7b8a84"/>',
  linkedin: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 10v6M8 7.5v.01M12 16v-6M12 12.5c0-1.5 1-2.5 2.3-2.5S16 11 16 12.5V16"/>',
  web: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
};
for (const [name, inner] of Object.entries(social)) {
  await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24"><g fill="none" stroke="#7b8a84" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${inner}</g></svg>`)).png().toFile(`${OUT}/${name}.png`);
}

// The green header: Flokefama green with soft curves, and a thin line of Flokefama red
const hero = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="440" viewBox="0 0 1200 440">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#084a2a"/><stop offset="1" stop-color="#0b6639"/></linearGradient>
<linearGradient id="a" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1f8f57" stop-opacity="0"/><stop offset="1" stop-color="#2aa866" stop-opacity="0.55"/></linearGradient></defs>
<rect width="1200" height="440" fill="url(#g)"/>
<path d="M420 440 C 640 160, 900 40, 1200 30 L1200 440 Z" fill="#0d7343" opacity="0.45"/>
<path d="M600 440 C 780 250, 980 150, 1200 140 L1200 440 Z" fill="#108a50" opacity="0.35"/>
<path d="M300 440 C 560 120, 860 -10, 1200 -20" fill="none" stroke="url(#a)" stroke-width="3"/>
<path d="M520 440 C 720 200, 960 90, 1200 80" fill="none" stroke="url(#a)" stroke-width="2"/>
<path d="M760 440 C 880 320, 1040 250, 1200 240" fill="none" stroke="${RED}" stroke-opacity="0.85" stroke-width="3"/>
</svg>`;
await sharp(Buffer.from(hero)).jpeg({ quality: 86, mozjpeg: true }).toFile(`${OUT}/header.jpg`);
console.log('done');
