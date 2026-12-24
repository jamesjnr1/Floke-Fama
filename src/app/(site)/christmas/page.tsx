import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Icon } from '@/components/ui/icon';
import { christmasLive, christmasOwnerPreview, greeting } from '@/lib/christmas';

// Checked again every 10 minutes, so the page appears shortly after midnight on 25 December
export const revalidate = 600;

export function generateMetadata(): Metadata {
  const g = greeting();
  return {
    title: g.title,
    description: g.short,
    alternates: { canonical: '/christmas' },
    openGraph: { title: g.title, images: [{ url: '/images/news/christmas-2026-og.jpg', width: 1200, height: 630, alt: 'The Flokefama season’s greetings flyer' }] },
    twitter: { card: 'summary_large_image', images: ['/images/news/christmas-2026-og.jpg'] },
  };
}

/**
 * The season's greeting, opened from the home page slide: the full flyer, with the message beside it (not a news
 * post). Merry Christmas until 31 December; Happy New Year from 1 January (lib/christmas.ts).
 */
export default async function ChristmasPage() {
  if (!christmasLive(Date.now(), await christmasOwnerPreview())) notFound();
  const g = greeting();
  return (
    <section aria-labelledby="xmas-title" className="relative isolate overflow-hidden bg-[#fbf8f1] pb-16 pt-32 md:pb-24 md:pt-40">
      <div className="mx-auto grid max-w-[1200px] items-center gap-10 px-5 md:px-10 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
        <div className="relative mx-auto w-full max-w-[560px] shadow-[0_40px_80px_-40px_rgb(80_55_20/0.45)]">
          <Image src={g.flyer.src} alt={g.flyer.alt} width={g.flyer.width} height={g.flyer.height} priority quality={92} sizes="(min-width: 1024px) 1100px, 100vw" className="h-auto w-full" />
        </div>
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#a87a22]">Season’s greetings · {g.date}</p>
          <h1 id="xmas-title" className="display mt-5 text-[clamp(2.25rem,1.5rem+2.6vw,3.75rem)] leading-[1.05] text-ink">
            {g.first} <span className="text-brand-600">from Flokefama</span>
          </h1>
          {g.body.map((t, i) => (
            <p key={i} className={`no-justify ${i ? 'mt-4' : 'mt-6'} max-w-xl text-lg leading-relaxed text-ink-2`}>
              {t}
            </p>
          ))}
          <p className="mt-6 text-xl font-bold text-brand-700">{g.close}</p>
          <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3">
            <Link href="/" className="group inline-flex items-center gap-1.5 font-semibold text-brand-700 hover:text-brand-800">
              Visit our home page <Icon name="fi-rr-arrow-small-right" className="transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
