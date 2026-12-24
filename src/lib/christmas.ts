/**
 * The 2026 Christmas greeting: the news post (/christmas) and the home slideshow's flyer slide switch on by
 * themselves at midnight on 25 December (Ghana time, GMT). The slide comes off after Epiphany; the post stays.
 * NEXT_PUBLIC_CHRISTMAS_PREVIEW=1 shows both early (for previews only; never set it in Vercel).
 */
const LIVE_FROM = Date.parse('2026-12-25T00:00:00Z');
const SLIDE_UNTIL = Date.parse('2027-01-07T00:00:00Z');
const preview = process.env.NEXT_PUBLIC_CHRISTMAS_PREVIEW === '1';
/** From midnight on 1 January 2027 (GMT) the slide and the greeting page say Happy New Year instead. */
const NEW_YEAR_FROM = Date.parse('2027-01-01T00:00:00Z');
const newYearPreview = process.env.NEXT_PUBLIC_NEW_YEAR_PREVIEW === '1';

/** Whether the Christmas news post is published (or shown early to the owner's private preview). */
export const christmasLive = (now = Date.now(), owner = false) => preview || owner || now >= LIVE_FROM;

/** Whether the home slideshow shows the Christmas flyer. */
export const christmasSlideOn = (now = Date.now(), owner = false) => preview || owner || (now >= LIVE_FROM && now < SLIDE_UNTIL);

/** The owner's private preview (api/christmas-preview): a cookie for the browser, and draft mode for the server. */
export const PREVIEW_COOKIE = 'xmas_preview';
/** SHA-256 of the private preview key (the key itself is not in the code). */
export const PREVIEW_KEY_SHA256 = 'ff9d66df6520c0c48530c89d6d89046698ca3797ebe3181783b39c847050dccd';

/** On the server: whether this visitor opened the private preview (draft mode on and the preview cookie set). */
export async function christmasOwnerPreview(): Promise<boolean> {
  try {
    const { cookies, draftMode } = await import('next/headers');
    return (await draftMode()).isEnabled && (await cookies()).get(PREVIEW_COOKIE)?.value === '1';
  } catch {
    return false; // outside a request (build time)
  }
}

export const CHRISTMAS_HREF = '/christmas';
export const christmasFlyer = {
  src: '/images/news/christmas-2026.webp',
  alt: 'Merry Christmas from Flokefama: May your Christmas be filled with happiness, warmth and unforgettable memories, and may the coming year bring even greater moments to celebrate. Merry Christmas and a joyful New Year!',
  width: 2000,
  height: 2500,
  backdrop: '#f6efe1',
};

/** Whether the greeting has turned to the New Year (1 January onwards). */
export const isNewYear = (now = Date.now()) => newYearPreview || now >= NEW_YEAR_FROM;

export const newYearFlyer = {
  src: '/images/news/new-year-2027.webp',
  alt: 'Happy New Year 2027 from Flokefama, with the Ghana Club 100 award: Wishing you and your loved ones a year filled with good health, joy and success. Thank you for trusting us.',
  width: 1500,
  height: 2000,
};

/** The words of the greeting, for the slide and the page: Christmas until 31 December, then the New Year. */
export function greeting(now = Date.now()) {
  if (isNewYear(now)) {
    return {
      flyer: newYearFlyer,
      title: 'Happy New Year from Flokefama',
      first: 'Happy New Year',
      date: '1 January 2027',
      short: 'Wishing you and your loved ones a year filled with good health, joy and success. Thank you for trusting us.',
      link: 'Read our New Year message',
      body: [
        'Wishing you and your loved ones a year filled with good health, joy and success. Thank you for trusting us.',
        'As we step into 2027, we thank the hospitals, clinics, laboratories and healthcare professionals across Ghana and West Africa who rely on us. Your work saves lives every day, and we are proud to support it with the equipment, reagents and engineering care you depend on.',
        'We look forward to serving you with the same dedication in the year ahead, together with our partners and the whole Flokefama team.',
      ],
      close: 'Happy New Year!',
    };
  }
  return {
    flyer: christmasFlyer,
    title: 'Merry Christmas from Flokefama',
    first: 'Merry Christmas',
    date: '25 December 2026',
    short: 'May your Christmas be filled with happiness, warmth and unforgettable memories, and may the coming year bring even greater moments to celebrate.',
    link: 'Read our Christmas message',
    body: [
      'May your Christmas be filled with happiness, warmth and unforgettable memories, and may the coming year bring even greater moments to celebrate.',
      'As this year comes to a close, we would like to thank the hospitals, clinics, laboratories and healthcare professionals across Ghana and West Africa who have trusted us to serve them. Your work saves lives every day, and it is a privilege to support it with the equipment, reagents and engineering care you rely on.',
      'We are also grateful to our partners and to every member of the Flokefama team, whose dedication made this a year to remember. We look forward to working with you in the year ahead.',
    ],
    close: 'Merry Christmas and a joyful New Year!',
  };
}
