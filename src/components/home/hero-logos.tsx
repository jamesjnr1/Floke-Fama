import Image from 'next/image';
import { getSite } from '@/lib/site';

/** Same visual area for every logo, so a wide wordmark and a round crest read as the same size. */
function box(w: number, h: number, area: number, maxW: number, maxH: number) {
  const ratio = w / h;
  let height = Math.min(Math.sqrt(area / ratio), maxH);
  let width = height * ratio;
  if (width > maxW) {
    width = maxW;
    height = width / ratio;
  }
  return { width: Math.round(width), height: Math.round(height) };
}

/**
 * Our Clients & Partners, under the hero: a white band with the real logos (no boxes): one still row on computers, one
 * slowly moving line on phones and tablets. Hospitals show only their logo: no name is written on the page (their name is the
 * alt text).
 */
export async function HeroLogos() {
  const { technologyPartners, clients } = await getSite();
  const logos = [
    ...technologyPartners.map((l) => ({ name: l.name, logo: l.logo, w: l.w, h: l.h })),
    ...clients.filter((c) => c.logo).map((c) => ({ name: c.name, logo: c.logo, w: c.w, h: c.h })),
  ];
  // Computers: one still row, every logo once
  const row = logos.map((l) => {
    const big = l.logo ? box(l.w, l.h, 7000, 170, 72) : null;
    return (
      <li key={l.name} className="flex h-24 shrink items-center justify-center px-4 xl:px-6">
        {l.logo && big ? (
          <Image
            src={l.logo}
            alt={l.name}
            width={big.width}
            height={big.height}
            style={{ '--lw': `${big.width}px`, '--lh': `${big.height}px` } as React.CSSProperties}
            className="h-auto max-h-[var(--lh)] w-[var(--lw)] max-w-full object-contain transition-transform duration-300 hover:scale-105"
          />
        ) : (
          <span className="whitespace-nowrap text-4xl font-extrabold tracking-[-0.03em] text-ink">{l.name}</span>
        )}
      </li>
    );
  });
  // Phones and tablets: one line that moves slowly to the left. The logos are drawn twice, so the line loops without a
  // gap; the second copy is hidden from screen readers
  const lane = (copy: number) =>
    logos.map((l) => {
      const small = l.logo ? box(l.w, l.h, 3400, 110, 52) : null;
      return (
        <li key={`${copy}-${l.name}`} aria-hidden={copy > 0 || undefined} className={`flex h-[72px] shrink-0 items-center justify-center px-5 md:h-20 md:px-7${copy > 0 ? ' motion-reduce:hidden' : ''}`}>
          {l.logo && small ? (
            <Image src={l.logo} alt={copy > 0 ? '' : l.name} width={small.width} height={small.height} className="h-auto w-auto object-contain" style={{ width: small.width, maxHeight: small.height }} />
          ) : (
            <span className="whitespace-nowrap text-2xl font-extrabold tracking-[-0.03em] text-ink">{l.name}</span>
          )}
        </li>
      );
    });

  return (
    <div className="shrink-0 border-t border-line bg-white py-5 text-ink md:py-6">
      <h2 className="mx-auto max-w-[1280px] px-5 text-[clamp(1.375rem,1.1rem+0.8vw,1.875rem)] font-bold tracking-[-0.03em] md:px-10">
        Our Clients &amp; Partners
      </h2>
      {/* Computers: one even, still row */}
      <ul className="mx-auto mt-2 hidden max-w-[1440px] flex-nowrap items-center justify-center px-10 py-2 lg:flex">{row}</ul>
      {/* Phones and tablets: one moving line that runs into a thin upright line, lined up with the heading, and
          disappears behind it (a clean edge, no fade); it pauses while touched, and with reduced motion it stays still
          and can be swiped instead */}
      <div className="ml-5 mt-3 overflow-hidden border-l-2 border-ink/25 motion-reduce:overflow-x-auto md:ml-10 lg:hidden">
        <ul className="flex w-max animate-marquee items-center [animation-duration:38s] active:[animation-play-state:paused] hover:[animation-play-state:paused] motion-reduce:animate-none">
          {lane(0)}
          {lane(1)}
        </ul>
      </div>
    </div>
  );
}
