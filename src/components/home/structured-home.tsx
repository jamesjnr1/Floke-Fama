import Image from 'next/image';
import { ArrowRight } from 'lucide-react';
import { getSite } from '@/lib/site';
import Link from 'next/link';
import { PurposeBlocks } from '@/components/about/purpose-blocks';
import { CountUp } from '@/components/motion/count-up';
import { Reveal } from '@/components/motion/reveal';
import { Button } from '@/components/ui/button';
import { getMetrics } from '@/lib/data';
import { Rich } from '@/components/ui/rich';

/**
 * The 'structured' home page: after the hero, a calm run of sections in one rhythm, each a contained block with
 * generous space around it. Stats band, what we do, the film (full width), the six pillars (the original cards, on green),
 * mission / vision / aim in their colours, testimonials and a closing call to action. The light sections share
 * one white background and their patterns fade out before the edges, so the page reads as one continuous surface.
 */

const green = 'bg-[linear-gradient(135deg,#0a5a33_0%,#06482a_60%,#043822_100%)]';

/** Faint concentric circles in a corner, as on the figures band and the closing panel. */
const Rings = ({ className = 'border-white/10' }: { className?: string }) => (
  <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 -z-10">
    {[260, 380, 500].map((s) => (
      <span key={s} className={`absolute right-0 top-0 rounded-full border ${className}`} style={{ width: s, height: s, transform: `translate(${(s - 260) / 2}px, -${(s - 260) / 2}px)` }} />
    ))}
  </div>
);

const Chip = ({ children }: { children: React.ReactNode }) => <p className="inline-block w-fit bg-brand-50 px-2.5 py-1 text-[0.75rem] font-semibold uppercase tracking-[0.08em] text-brand-700">{children}</p>;

/**
 * The figures, in a contained green band: the first two Figures from the Studio (their number, and their “Label on the
 * home page” or else these short labels), then the highlight (No.1, Site content → Home).
 */
const homeLabels = ['Hospitals and laboratories served', 'Successful system integrations'];
export async function StatsBand() {
  const [figures, { text }] = await Promise.all([getMetrics(), getSite()]);
  return (
    <section aria-label="Flokefama in numbers" className="bg-paper pt-16 md:pt-24">
      <div className="mx-auto max-w-[1280px] px-5 md:px-10">
        <Reveal className={`relative isolate overflow-hidden ${green} text-white`}>
          <Rings />
          <ul className="grid divide-y divide-white/15 text-center md:grid-cols-3 md:divide-x md:divide-y-0">
            {figures.slice(0, 2).map((m, i) => (
              <li key={m.label} className="px-6 py-10 md:py-14">
                <p className="text-[clamp(2.75rem,2rem+2.4vw,4rem)] font-bold leading-none tracking-[-0.04em]">
                  <CountUp value={m.value} suffix={m.suffix} />
                </p>
                <p className="mt-3 text-white/80">{m.homeLabel || homeLabels[i] || m.label}</p>
              </li>
            ))}
            <li className="px-6 py-10 md:py-14">
              <p className="text-[clamp(2.75rem,2rem+2.4vw,4rem)] font-bold leading-none tracking-[-0.04em]">{text.home.highlightValue}</p>
              <p className="mt-3 text-white/80">
                {text.home.highlightLabel} ·{' '}
                <Link href="/awards" className="font-medium text-white underline underline-offset-4 hover:text-white/80">
                  Awards
                </Link>
              </p>
            </li>
          </ul>
        </Reveal>
      </div>
    </section>
  );
}

/** What we do: the photo on a soft green panel, the text on the right. */
export async function WhatWeDo() {
  const { photos, text } = await getSite();
  return (
    <section aria-labelledby="what-we-do" className="pattern-dots pattern-soft pattern-r bg-paper pt-16 md:pt-32">
      <div className="mx-auto grid max-w-[1280px] items-center gap-12 px-5 md:px-10 lg:grid-cols-2 lg:gap-20">
        <Reveal className="relative bg-brand-50 p-8 md:p-12">
          <div className="relative aspect-[4/3] overflow-hidden bg-white">
            <Image src={photos.whatWeDo} alt="Hospital equipment: an oxygen concentrator, a hospital bed, a patient monitor and a wheelchair" fill sizes="(min-width: 1024px) 520px, 100vw" className="object-cover" />
          </div>
        </Reveal>
        <Reveal delay={0.08}>
          <Chip>What we do</Chip>
          <h2 id="what-we-do" className="display mt-4 text-[clamp(2rem,1.2rem+2.4vw,3rem)] text-ink">
            {text.home.whatWeDoTitle}
          </h2>
          <p className="no-justify mt-5 text-lg leading-relaxed text-ink-3">
            <Rich text={text.home.whatWeDoBody} />
          </p>
          <Button asChild arrow="right" className="mt-8">
            <Link href="/about">About us</Link>
          </Button>
        </Reveal>
      </div>
    </section>
  );
}

/** Mission, vision and aim under one heading, in their own colours (green, red, teal), as before. */
export async function PurposeCards() {
  const { text } = await getSite();
  return (
    <section aria-labelledby="purpose-title" className="bg-paper pt-16 md:pt-28">
      <div className="mx-auto max-w-[1280px] px-5 md:px-10">
        {/* Left-aligned like the home page's other headings */}
        <Reveal className="max-w-2xl">
          <Chip>Our purpose</Chip>
          <h2 id="purpose-title" className="display mt-4 text-[clamp(2rem,1.2rem+2.2vw,2.75rem)] text-ink">
            {text.home.purposeTitle}
          </h2>
          <p className="mt-4 text-lg text-ink-3">{text.home.purposeLead}</p>
        </Reveal>
        <PurposeBlocks className="mt-12" />
      </div>
    </section>
  );
}

/** Closing call to action: a full-width green band with the claim, the two next steps and three products rising from the bottom. */
export async function ClosingCta() {
  const { text } = await getSite();
  // The heading ends in a red full stop, as in the logo
  const ctaTitle = text.home.ctaTitle.replace(/\.\s*$/, '');
  const products = [
    { src: '/images/products/auto-heamatology-analyzer-bc5150.webp', alt: 'Mindray BC-5150 haematology analyser' },
    { src: '/images/products/patient-monitor-comen.webp', alt: 'Comen patient monitor' },
    { src: '/images/products/autoclave-machine-35l.webp', alt: 'Autoclave machine, 35 litres' },
  ];
  return (
    <section aria-labelledby="closing-cta" className={`relative isolate overflow-hidden ${green} text-white`}>
      <Rings />
      <div className="mx-auto grid max-w-[1280px] items-center gap-12 px-5 pt-16 md:px-10 md:pt-24 lg:grid-cols-[1fr_1.1fr] lg:pt-0">
        <Reveal className="pb-16 md:pb-0 lg:py-24">
          <h2 id="closing-cta" className="display text-[clamp(2.25rem,1.4rem+2.6vw,3.5rem)] text-white">
            {ctaTitle}<span className="text-signal">.</span>
          </h2>
          <p className="no-justify mt-5 max-w-xl text-lg leading-relaxed text-white/80">{text.home.ctaLead}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Button asChild size="lg" arrow="right" className="bg-white text-brand-800 hover:bg-white/90">
              <Link href="/products">Request a quote</Link>
            </Button>
            <Button asChild size="lg" variant="red" arrow="right">
              <Link href="/support">Contact us</Link>
            </Button>
          </div>
        </Reveal>
        {/* Not on phones: the band ends with the buttons, straight above the footer */}
        <Reveal delay={0.08} className="hidden grid-cols-3 items-end gap-3 self-end md:grid">
          {products.map((p, i) => (
            <div key={p.src} className={`relative bg-white ${i === 1 ? 'h-[260px] md:h-[340px]' : 'h-[200px] md:h-[260px]'}`}>
              <Image src={p.src} alt={p.alt} fill sizes="(min-width: 1024px) 220px, 33vw" className="object-contain p-4 md:p-6" />
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  );
}

/**
 * Ghana Club 100, 2026, featured at the top of the Awards page: a full-width deep green band with gold accents, the two
 * results as cards (gold No. 27, red No. 1 on cream) and the poster in a softly rounded frame. Links to the news story.
 */
const gold = 'bg-[linear-gradient(180deg,#f6dd92_0%,#d9b65c_55%,#b8913a_100%)] bg-clip-text text-transparent';
export function AwardSpotlight() {
  return (
    <section aria-labelledby="award-spotlight" className="relative isolate overflow-hidden bg-[radial-gradient(120%_90%_at_15%_0%,#145a38_0%,#0b4129_45%,#06301f_100%)] py-20 text-white md:py-28">
      <div className="mx-auto grid max-w-[1280px] items-center gap-14 px-5 md:px-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-20">
        <Reveal>
          <p className="text-[0.8rem] font-semibold uppercase tracking-[0.16em] text-[#e2c271]">22nd edition · 18 November 2026</p>
          <h2 id="award-spotlight" className="display mt-5 text-[clamp(2.25rem,1.3rem+2.8vw,3.75rem)] text-white">
            Ghana Club 100 <br className="hidden sm:block" />
            Awards 2026<span className="text-[#e2c271]">.</span>
          </h2>
          <dl className="mt-10 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-[#e2c271]/35 bg-white/[0.06] p-7 backdrop-blur-sm">
              <dt className="sr-only">Overall ranking</dt>
              <dd className={`text-[clamp(3rem,2.2rem+2.4vw,4.25rem)] font-bold leading-none tracking-[-0.04em] ${gold}`}>No. 27</dd>
              <dd className="mt-4 text-white/80">Ranked among Ghana’s top 100 companies</dd>
            </div>
            <div className="rounded-2xl border border-[#e2c271]/50 bg-[#fbf7ee] p-7 text-ink">
              <dt className="sr-only">Sector ranking</dt>
              <dd className="text-[clamp(3rem,2.2rem+2.4vw,4.25rem)] font-bold leading-none tracking-[-0.04em] text-signal">No. 1</dd>
              <dd className="mt-4 text-ink-2">Sector Lead, Healthcare &amp; Pharmaceuticals</dd>
            </div>
          </dl>
          <p className="no-justify mt-9 max-w-xl text-lg leading-relaxed text-white/80">First in the sector again after the 21st edition, organised by the Ghana Investment Promotion Authority (GIPA).</p>
          <Link
            href="/news/flokefama-honoured-at-the-22nd-ghana-club-100-awards"
            className="group mt-9 inline-flex h-14 items-center gap-3 rounded-full bg-white px-8 font-semibold text-brand-800 ring-1 ring-[#e2c271]/60 transition hover:bg-[#fbf7ee]"
          >
            Read the story <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" aria-hidden />
          </Link>
        </Reveal>
        <Reveal delay={0.08} className="mx-auto w-full max-w-[440px]">
          <div className="rounded-3xl border border-[#e2c271]/30 bg-white/[0.05] p-2.5 shadow-[0_60px_100px_-50px_rgb(0_0_0/0.9)]">
            <div className="relative aspect-[720/958] overflow-hidden rounded-2xl bg-midnight">
              <Image src="/images/awards/ghana-club-100-2026-poster.webp" alt="Ghana Club 100 Awards 2026: Flokefama, No. 27, and Sector Lead No. 1 in Healthcare and Pharmaceuticals" fill sizes="(min-width: 1024px) 440px, 90vw" className="object-cover" />
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
