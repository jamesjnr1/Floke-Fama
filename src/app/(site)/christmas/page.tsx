import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Icon } from '@/components/ui/icon';
import { christmasFlyer, christmasLive, christmasOwnerPreview } from '@/lib/christmas';

// Checked again every 10 minutes, so the page appears shortly after midnight on 25 December
export const revalidate = 600;

export const metadata: Metadata = {
  title: 'Merry Christmas from Flokefama',
  description: 'May your Christmas be filled with happiness, warmth and unforgettable memories, and may the coming year bring even greater moments to celebrate.',
  alternates: { canonical: '/christmas' },
  openGraph: { title: 'Merry Christmas from Flokefama', images: [{ url: '/images/news/christmas-2026-og.jpg', width: 1200, height: 630, alt: 'The Flokefama Christmas 2026 flyer' }] },
  twitter: { card: 'summary_large_image', images: ['/images/news/christmas-2026-og.jpg'] },
};

/** The Christmas 2026 greeting: the full flyer, with a short message beside it (not a regular news article). */
export default async function ChristmasPage() {
  if (!christmasLive(Date.now(), await christmasOwnerPreview())) notFound();
  return (
    <section aria-labelledby="xmas-title" className="relative isolate overflow-hidden bg-[#fbf8f1] pb-16 pt-32 md:pb-24 md:pt-40">
      <div className="mx-auto grid max-w-[1200px] items-center gap-10 px-5 md:px-10 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
        <div className="relative mx-auto w-full max-w-[560px] shadow-[0_40px_80px_-40px_rgb(80_55_20/0.45)]">
          <Image src={christmasFlyer.src} alt={christmasFlyer.alt} width={christmasFlyer.width} height={christmasFlyer.height} priority sizes="(min-width: 1024px) 560px, 92vw" className="h-auto w-full" />
        </div>
        <div>
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-ink-3">
            <Link href="/events#news" className="hover:text-ink">News, Blog &amp; Press</Link>
            <Icon name="fi-rr-angle-small-right" />
            <span>25 December 2026</span>
          </nav>
          <h1 id="xmas-title" className="display mt-5 text-[clamp(2.25rem,1.5rem+2.6vw,3.75rem)] leading-[1.05] text-ink">
            Merry Christmas <span className="text-brand-600">from Flokefama</span>
          </h1>
          <p className="no-justify mt-6 max-w-xl text-lg leading-relaxed text-ink-2">
            May your Christmas be filled with happiness, warmth and unforgettable memories, and may the coming year bring even greater moments to celebrate.
          </p>
          <p className="no-justify mt-4 max-w-xl text-lg leading-relaxed text-ink-2">
            As this year comes to a close, we would like to thank the hospitals, clinics, laboratories and healthcare professionals across Ghana and West Africa who have trusted us to serve them. Your work saves lives every day, and it is a privilege to support it with the equipment, reagents and engineering care you rely on.
          </p>
          <p className="no-justify mt-4 max-w-xl text-lg leading-relaxed text-ink-2">
            We are also grateful to our partners and to every member of the Flokefama team, whose dedication made this a year to remember. We look forward to working with you in the year ahead.
          </p>
          <p className="mt-6 text-xl font-bold text-brand-700">Merry Christmas and a joyful New Year!</p>
          <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3">
            <Link href="/" className="group inline-flex items-center gap-1.5 font-semibold text-brand-700 hover:text-brand-800">
              Visit our home page <Icon name="fi-rr-arrow-small-right" className="transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link href="/events#news" className="group inline-flex items-center gap-1.5 font-semibold text-ink-2 hover:text-ink">
              All news <Icon name="fi-rr-arrow-small-right" className="transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
