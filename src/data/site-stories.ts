import type { Article } from '@/data/articles';
import { isNewSince } from '@/lib/new-label';
import { CHRISTMAS_HREF, christmasFlyer, christmasLive } from '@/lib/christmas';

/** A news story that opens another page of the site instead of a news article. */
export type Story = Article & { href?: string };

/** Whether a story still carries its red “New” label: for a month from its date (lib/new-label.ts). */
export const isNew = (a: Story, now = Date.now()) => isNewSince(a.date, now);

/** Where a story opens: its own page, or its news article. */
export const storyHref = (a: Story) => a.href ?? `/news/${a.slug}`;

const CITI = 'https://www.citinewsroom.com/2026/11/flokefama-renovates-hands-over-laboratory-department-at-kpone-hospital/';
/** A photo of the renovated laboratory, without a caption under it. */
const photo = (name: string, width: number, height: number) => ({ type: 'img' as const, src: `/images/csr/${name}.webp`, alt: 'Kpone Hospital Laboratory Department, renovated by Flokefama', width, height, caption: false });

/**
 * The Kpone Hospital laboratory renovation, handed over on 9 November 2026: a news article of its own (/news/…), first
 * in Featured news (home) and in News, Blog & Press (Events & News). Facts as reported by Citi Newsroom.
 */
export const kponeStory: Story = {
  slug: 'kpone-hospital-laboratory-renovation',
  title: 'Flokefama renovates and hands over the Laboratory Department at Kpone Hospital',
  date: '2026-11-09',
  categories: ['News', 'CSR'],
  excerpt:
    'Flokefama has renovated and handed over the Laboratory Department of Kpone Hospital in the Kpone-Katamanso Municipality, to strengthen healthcare delivery and improve diagnostic services for the community.',
  image: { src: '/images/csr/kpone-1.webp', alt: 'The renovated Kpone Hospital Laboratory Department', width: 1080, height: 720 },
  blocks: [
    {
      type: 'p',
      runs: [
        { t: 'Flokefama Company Limited', b: true },
        { t: ' has renovated and handed over the Laboratory Department of ' },
        { t: 'Kpone Hospital', b: true },
        { t: ' in the Kpone-Katamanso Municipality. The handover took place on 9 November 2026.' },
      ],
    },
    {
      type: 'p',
      runs: [{ t: 'The project was carried out to strengthen healthcare delivery and improve diagnostic services at the hospital. A modern laboratory helps doctors make timely clinical decisions and supports quality care for every patient who comes through its doors.' }],
    },
    photo('kpone-handover', 1080, 1052),
    { type: 'h', text: 'Giving back to the community' },
    {
      type: 'p',
      runs: [{ t: 'Speaking at the ceremony, Flokefama’s CEO, ' }, { t: 'Emmanuel Kenney', b: true }, { t: ', said the project reflects the company’s commitment to supporting healthcare and giving back to the communities it serves.' }],
    },
    { type: 'quote', runs: [{ t: 'At Flokefama, giving back is not just a gesture. It is a core responsibility.' }] },
    { type: 'h', text: 'A renovated laboratory' },
    {
      type: 'p',
      runs: [{ t: 'The renovation brought the department’s reception, corridors and laboratory rooms up to date, with new worktops, doors and windows, ready for modern diagnostic equipment.' }],
    },
    photo('kpone-4', 1080, 718),
    photo('kpone-corridor-1', 1080, 720),
    photo('kpone-3', 1080, 720),
    photo('kpone-sign', 1080, 540),
    { type: 'h', text: 'At the handover' },
    {
      type: 'p',
      runs: [
        { t: 'The ceremony was attended by the Acting Greater Accra Regional Director of Health Services, ' },
        { t: 'Dr Robert Amesiya', b: true },
        { t: ', and the Municipal Chief Executive for Kpone-Katamanso, ' },
        { t: 'Samuel Tetteh Kwashie Morton', b: true },
        { t: ', together with hospital management and staff, community leaders and other stakeholders.' },
      ],
    },
    {
      type: 'p',
      runs: [{ t: 'Flokefama thanks the health authorities, the Kpone-Katamanso Municipal Assembly, the management of Kpone Hospital and all its partners for their collaboration on the project.' }],
    },
    photo('kpone-2', 1080, 720),
    {
      type: 'p',
      runs: [
        { t: 'Read the report on ' },
        { t: 'Citi Newsroom', href: CITI },
        { t: ', and see more of Flokefama’s work in hospitals and communities on our ' },
        { t: 'CSR page', href: '/csr#kpone' },
        { t: '.' },
      ],
    },
  ],
  source: CITI,
};

/** A photo from the Ghana Club 100 awards night, without a caption under it. */
const gcPhoto = (name: string, alt: string, width = 853, height = 1280) => ({ type: 'img' as const, src: `/images/news/ghana-club-100-2026-${name}.webp`, alt, width, height, caption: false });

/**
 * The 22nd edition of the Ghana Club 100 Awards, held on 18 November 2026: a news article of its own (/news/…), first
 * in Featured news (home) and in News, Blog & Press (Events & News). The video of the night is still to come.
 */
export const gc100Story: Story = {
  slug: 'flokefama-honoured-at-the-22nd-ghana-club-100-awards',
  title: 'Flokefama honoured at the 22nd Ghana Club 100 Awards',
  date: '2026-11-18',
  categories: ['News'],
  excerpt:
    'Flokefama has been ranked No. 27 among Ghana’s top companies and named sector lead for Healthcare and Pharmaceuticals at the 22nd edition of the Ghana Club 100 Awards.',
  image: { src: '/images/news/ghana-club-100-2026-team.webp', alt: 'The Flokefama team with the Ghana Club 100 2026 trophy', width: 1080, height: 720 },
  blocks: [
    {
      type: 'p',
      runs: [
        { t: 'Flokefama Company Limited', b: true },
        { t: ' has been honoured at the ' },
        { t: '22nd edition of the Ghana Club 100 Awards', b: true },
        { t: ', held on 18 November 2026 and organised by the Ghana Investment Promotion Authority (GIPA).' },
      ],
    },
    {
      type: 'p',
      runs: [
        { t: 'The company was ranked ' },
        { t: 'No. 27', b: true, hl: true },
        { t: ' in the Ghana Club 100 rankings for 2026 and named ' },
        { t: 'sector lead, No. 1 in Healthcare and Pharmaceuticals', b: true, hl: true },
        { t: '.' },
      ],
    },
    {
      type: 'p',
      runs: [{ t: 'The Ghana Club 100 recognises the country’s top-performing companies each year. This follows the 21st edition, where Flokefama was also ranked first in the Healthcare sector.' }],
    },
    { type: 'h', text: 'Received by our CEO' },
    {
      type: 'p',
      runs: [{ t: 'The award was received on behalf of the company by Flokefama’s CEO, ' }, { t: 'Emmanuel Kenney', b: true }, { t: ', joined on stage by our General Manager, ' }, { t: 'Mrs. Davida', b: true }, { t: '.' }],
    },
    { type: 'video', src: '/videos/ghana-club-100-2026.mp4', poster: '/videos/ghana-club-100-2026-poster.webp', title: 'Flokefama receives its award at the 22nd Ghana Club 100 Awards', width: 688, height: 384 },
    { type: 'h', text: 'In conversation with our CEO' },
    {
      type: 'p',
      runs: [
        { t: 'At the ceremony, Emmanuel Kenney spoke with the Ghana Club 100 team about what Flokefama does, what this year’s ranking means, and the company’s work across all 16 regions of Ghana. Looking ahead, he set the goal of moving into the top ten, as Flokefama grows its offerings and expands across West Africa.' },
      ],
    },
    { type: 'quote', runs: [{ t: 'Our tagline is saving lives. We are the back end, ensuring that at the front end everything is done correctly.' }] },
    { type: 'video', src: '/videos/ghana-club-100-2026-interview.mp4', poster: '/videos/ghana-club-100-2026-interview-poster.webp', title: 'Emmanuel Kenney, CEO of Flokefama, interviewed at the 22nd Ghana Club 100 Awards', width: 1280, height: 720 },
    { type: 'h', text: 'Thank you' },
    {
      type: 'p',
      runs: [
        { t: 'Flokefama thanks GIPA, its customers, partners and every member of staff for this recognition. See all our awards on the ' },
        { t: 'Awards page', href: '/awards' },
        { t: '.' },
      ],
    },
    gcPhoto('stage-1', 'Emmanuel Kenney and General Manager Mrs. Davida receive the Ghana Club 100 award on stage at the 22nd Ghana Club 100 Awards', 1080, 720),
    gcPhoto('stage-2', 'Emmanuel Kenney and Mrs. Davida with the Ghana Club 100 trophy on stage as Flokefama’s profile is shown on screen', 1080, 720),
    gcPhoto('stage-3', 'Emmanuel Kenney and Mrs. Davida are congratulated on stage beside the Flokefama logo', 1080, 720),
    gcPhoto('team', 'The Flokefama team at the 22nd Ghana Club 100 Awards', 1080, 720),
    gcPhoto('ceo', 'Flokefama’s CEO, Emmanuel Kenney, with the Ghana Club 100 2026 trophy', 720, 1080),
    gcPhoto('ceo-2', 'Emmanuel Kenney with the Ghana Club 100 22nd edition trophy', 720, 1080),
    gcPhoto('duo', 'Emmanuel Kenney and General Manager Mrs. Davida with the Ghana Club 100 2026 trophy', 720, 1080),
    gcPhoto('trio', 'Emmanuel Kenney, Mrs. Davida and a member of the Flokefama team with the Ghana Club 100 2026 trophy', 720, 1080),
    gcPhoto('red-carpet', 'Mrs. Davida, General Manager, at the 22nd Ghana Club 100 Awards', 720, 1080),
  ],
  source: '',
};

/**
 * The Christmas 2026 greeting: the full flyer with a short message beside it, on a page of its own (/christmas).
 * It appears in the news lists from 25 December (lib/christmas.ts).
 */
export const christmasStory: Story = {
  slug: 'merry-christmas-2026',
  title: 'Merry Christmas from Flokefama',
  date: '2026-12-25',
  categories: ['News'],
  excerpt:
    'May your Christmas be filled with happiness, warmth and unforgettable memories, and may the coming year bring even greater moments to celebrate. Merry Christmas and a joyful New Year!',
  image: christmasFlyer,
  blocks: [],
  source: '',
  href: CHRISTMAS_HREF,
};

/** The site's own stories, newest first: first in Featured news and in News, Blog & Press. The Christmas greeting only once it is live. */
export const getSiteStories = (now = Date.now(), owner = false): Story[] => [...(christmasLive(now, owner) ? [christmasStory] : []), gc100Story, kponeStory];

/**
 * The news list, newest first, with the site's own stories added. A story that is also in the Studio is taken from
 * the Studio (so it can be edited there); the copy here is only a fallback.
 */
export const withSiteStories = <T extends { slug: string; date: string }>(list: T[], owner = false): (T | Story)[] => {
  const own = getSiteStories(Date.now(), owner);
  return [...own.filter((s) => !list.some((a) => a.slug === s.slug)), ...list].sort((a, b) => b.date.localeCompare(a.date));
};
