/**
 * The 2026 Christmas greeting: the news post (/christmas) and the home slideshow's flyer slide switch on by
 * themselves at midnight on 25 December (Ghana time, GMT). The slide comes off after Epiphany; the post stays.
 * NEXT_PUBLIC_CHRISTMAS_PREVIEW=1 shows both early (for previews only; never set it in Vercel).
 */
const LIVE_FROM = Date.parse('2026-12-25T00:00:00Z');
const SLIDE_UNTIL = Date.parse('2027-01-07T00:00:00Z');
const preview = process.env.NEXT_PUBLIC_CHRISTMAS_PREVIEW === '1';

/** Whether the Christmas news post is published. */
export const christmasLive = (now = Date.now()) => preview || now >= LIVE_FROM;

/** Whether the home slideshow shows the Christmas flyer. */
export const christmasSlideOn = (now = Date.now()) => preview || (now >= LIVE_FROM && now < SLIDE_UNTIL);

export const CHRISTMAS_HREF = '/christmas';
export const christmasFlyer = {
  src: '/images/news/christmas-2026.webp',
  alt: 'Merry Christmas from Flokefama: May your Christmas be filled with happiness, warmth and unforgettable memories, and may the coming year bring even greater moments to celebrate. Merry Christmas and a joyful New Year!',
  width: 1600,
  height: 2000,
  backdrop: '#f6efe1',
};
