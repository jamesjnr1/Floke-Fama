import { ImageResponse } from 'next/og';
import { waveSvg, WAVE_H, WAVE_W } from '@/lib/email-wave';

/**
 * The emails' green header as one picture, a plain rectangle: the logo, the small line (k) and the thin title (t),
 * e.g. /api/email/wave?k=Thursday%2010%20December&t=Daily%20Statistics. It is a picture because mail apps can't show SVG, and because Gmail's dark
 * mode on phones recolours text and backgrounds (white title on green came out dark on black) but leaves pictures
 * alone. Without t it is the old wave alone (?v: a week of visits), for emails sent before. The address holds everything,
 * so the picture never changes and is cached for good.
 */
const fonts = new Map<string, Promise<ArrayBuffer | null>>();

/** A Google font as TTF (what the picture maker reads), only the letters needed; null if Google can't be reached. */
function googleFont(family: string, weight: number, text: string) {
  const key = `${family}:${weight}:${text}`;
  if (!fonts.has(key)) {
    fonts.set(
      key,
      (async () => {
        try {
          const css = await (await fetch(`https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@${weight}&text=${encodeURIComponent(text)}`)).text();
          const url = css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/)?.[1];
          return url ? await (await fetch(url)).arrayBuffer() : null;
        } catch {
          return null;
        }
      })(),
    );
  }
  return fonts.get(key)!;
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = url.searchParams;
  const values = (q.get('v') ?? '')
    .split(',')
    .slice(0, 14)
    .map((n) => Number(n))
    .filter((n) => Number.isFinite(n) && n >= 0 && n < 1e7);
  const wave = values.length >= 2 ? values : undefined;
  const title = (q.get('t') ?? '').trim().slice(0, 70);
  const kicker = (q.get('k') ?? '').trim().slice(0, 70).toUpperCase();
  const svg = (top: number) => `data:image/svg+xml;base64,${Buffer.from(waveSvg(wave, top)).toString('base64')}`;
  const cache = (res: Response) => (res.headers.set('Cache-Control', 'public, max-age=31536000, immutable'), res);

  if (!title) {
    // eslint-disable-next-line @next/next/no-img-element -- drawn into a picture, not a page
    return cache(new ImageResponse(<img src={svg(0)} width={WAVE_W} height={WAVE_H} alt="" />, { width: WAVE_W, height: WAVE_H }));
  }

  // Twice the email's size (580 wide) so it is sharp, a plain green rectangle; m=1: the phones' picture, narrower, so
  // shown at a phone's width its text stays a comfortable size
  const phone = q.get('m') === '1';
  const W = phone ? 760 : WAVE_W;
  const S = phone
    ? { top: 64, logo: 220, gap: 54, kick: 26, title: 64, perLine: 19, bottom: 66 }
    : { top: 76, logo: 240, gap: 80, kick: 24, title: 68, perLine: 28, bottom: 76 };
  const logoH = Math.round((S.logo * 52) / 240);
  const kickY = S.top + logoH + S.gap;
  const titleY = kicker ? kickY + S.kick + 16 : S.top + logoH + S.gap;
  const lines = Math.min(4, Math.max(1, Math.ceil(title.length / S.perLine)));
  const lineH = Math.round(S.title * 1.3);
  const H = titleY + lines * lineH + S.bottom;
  const box = `data:image/svg+xml;base64,${Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d7d47"/><stop offset="1" stop-color="#0a6a3c"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#g)"/></svg>`).toString('base64')}`;
  const [thin, bold, logo] = await Promise.all([
    googleFont('Raleway', 300, title),
    kicker ? googleFont('Open Sans', 700, kicker) : null,
    fetch(`${url.origin}/images/email/logo-on-green.png`).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null),
  ]);
  const font = [
    ...(thin ? [{ name: 'Raleway', data: thin, weight: 300 as const, style: 'normal' as const }] : []),
    ...(bold ? [{ name: 'Open Sans', data: bold, weight: 700 as const, style: 'normal' as const }] : []),
  ];
  return cache(
    new ImageResponse(
      (
        <div style={{ width: W, height: H, display: 'flex', position: 'relative' }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- drawn into a picture, not a page */}
          <img src={box} width={W} height={H} alt="" style={{ position: 'absolute', left: 0, top: 0 }} />
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element -- drawn into a picture, not a page
            <img src={`data:image/png;base64,${Buffer.from(logo).toString('base64')}`} width={S.logo} height={logoH} alt="" style={{ position: 'absolute', left: (W - S.logo) / 2, top: S.top }} />
          ) : null}
          {kicker ? (
            <div style={{ position: 'absolute', left: 0, top: kickY, width: W, display: 'flex', justifyContent: 'center', fontFamily: 'Open Sans', fontWeight: 700, fontSize: S.kick, letterSpacing: 0.5, color: '#cdeedb' }}>{kicker}</div>
          ) : null}
          <div style={{ position: 'absolute', left: 40, top: titleY, width: W - 80, display: 'flex', justifyContent: 'center', textAlign: 'center', fontFamily: 'Raleway', fontWeight: 300, fontSize: S.title, lineHeight: 1.3, letterSpacing: -1.4, color: '#ffffff' }}>{title}</div>
        </div>
      ),
      { width: W, height: H, fonts: font.length ? font : undefined },
    ),
  );
}
