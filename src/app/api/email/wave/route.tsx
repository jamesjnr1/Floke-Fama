import { ImageResponse } from 'next/og';
import { waveSvg, WAVE_H, WAVE_W } from '@/lib/email-wave';

/**
 * The emails' header wave as a picture (mail apps don't show SVG): /api/email/wave?v=57,76,38,43,84,94,67 draws a
 * week of visits, one dot a day; without ?v a fixed wave. The figures are in the address, so it never changes and
 * can be cached for good.
 */
export async function GET(req: Request) {
  const raw = new URL(req.url).searchParams.get('v') ?? '';
  const values = raw
    .split(',')
    .slice(0, 14)
    .map((n) => Number(n))
    .filter((n) => Number.isFinite(n) && n >= 0 && n < 1e7);
  const svg = waveSvg(values.length >= 2 ? values : undefined);
  const res = new ImageResponse(
    // eslint-disable-next-line @next/next/no-img-element -- drawn into a picture, not a page
    <img src={`data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`} width={WAVE_W} height={WAVE_H} alt="" />,
    { width: WAVE_W, height: WAVE_H },
  );
  res.headers.set('Cache-Control', 'public, max-age=31536000, immutable');
  return res;
}
