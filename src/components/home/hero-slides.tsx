'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { equipment } from '@/data/equipment';
import type { HeroMedia } from '@/lib/site-content';
import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils';
import { playVideo } from '@/lib/play-video';
import { CHRISTMAS_HREF, PREVIEW_COOKIE, christmasSlideOn, greeting } from '@/lib/christmas';

/** How long each slide shows before the next, in seconds. */
const SECONDS = 5; // the Christmas slide stays 20

/** Products from the shop, two to a slide, with the shop's own photos (on white). */
type Product = { slug: string; title: string; tag: string };
const pairs: [Product, Product][] = [
  [
    { slug: 'autoclave-machine-35l', title: 'Autoclave Machine 35L', tag: 'Sterilisation' },
    { slug: 'biological-microscope', title: 'Biological Microscope', tag: 'Laboratory' },
  ],
  [
    { slug: 'auto-heamatology-analyzer-bc5150', title: 'BC-5150 Haematology Analyser', tag: 'Mindray' },
    { slug: 'patient-monitor-comen', title: 'Patient Monitor', tag: 'Critical care' },
  ],
  [
    { slug: 'cpap-machine', title: 'CPAP Machine', tag: 'Respiratory' },
    { slug: 'dp-10-ultrasound', title: 'DP-10 Ultrasound', tag: 'Imaging' },
  ],
  [
    { slug: 'omron-m7', title: 'Omron M7 Blood Pressure Monitor', tag: 'Monitoring' },
    { slug: 'emergency-trolley', title: 'Emergency Trolley', tag: 'Emergency' },
  ],
];

type Slide = { key: string; label: string } & ({ kind: 'intro' } | { kind: 'christmas' } | { kind: 'media'; m: HeroMedia } | { kind: 'placeholder'; video: boolean } | { kind: 'equipment'; e: (typeof equipment)[number] } | { kind: 'products'; pair: [Product, Product] });

/**
 * The company first, then all the large equipment (unless the Studio says to show only the installations), then the
 * shop's products two to a slide, then the engineering department's installation photos and videos.
 */
/** Until the engineering department's photos and videos are uploaded, their slide shows our own engineers, marked "coming soon". */
const engineeringPlaceholder: HeroMedia = {
  kind: 'image',
  src: '/images/headers/team-engineers.webp',
  label: 'Flokefama engineering · Installation videos and photos coming soon',
  caption: 'Our engineers install, maintain and repair every system we supply',
};

const buildSlides = (media: HeroMedia[], mediaOnly: boolean): Slide[] => [
  { key: 'intro', label: 'Flokefama', kind: 'intro' },
  // The equipment and the shop's products first, then the engineering department's installation photos and videos
  ...(mediaOnly ? [] : equipment.map((e): Slide => ({ key: e.slug, label: e.title, kind: 'equipment', e }))),
  ...pairs.map((pair): Slide => ({ key: `products-${pair[0].slug}`, label: `${pair[0].title} and ${pair[1].title}`, kind: 'products', pair })),
  ...(media.length ? media : [engineeringPlaceholder]).map((m, i): Slide => ({ key: `media-${i}`, label: m.caption, kind: 'media', m })),
  // A placeholder for installation photos until the first ones are uploaded
  ...(media.length ? [] : [{ key: 'soon-photos', label: 'Installation photos coming soon', kind: 'placeholder', video: false } as Slide]),
];

/**
 * The hero as slides: the first is the company (passed in as `intro`), then one slide for each piece of large
 * equipment the CEO's review asks to feature (MRI, CT, mammography, X-ray, dialysis, incubators, ventilators,
 * ultrasound), each as its photo filling the hero with its name in a small caption; then products from the shop,
 * two to a slide, shown large side by side on white. The slides move on by
 * themselves; hovering or focusing the hero holds the slide, and with reduced motion nothing moves on by itself.
 * Swipe on touch screens, or use the chevrons at the sides (the first slide has only next).
 */
export function HeroSlides({ intro, media = [], mediaOnly = false, festive = false }: { intro: React.ReactNode; media?: HeroMedia[]; mediaOnly?: boolean; festive?: boolean }) {
  // Over the festive season (25 December to Epiphany, lib/christmas.ts) the hero is the Christmas slide alone; the other
  // slides come back after it. The server already sends the page that way (`festive`), so nothing swaps on load; the
  // visitor's clock then confirms it, so a page cached across the start or the end still changes on the day.
  const christmasOnly = (): Slide[] => [{ key: 'christmas', label: greeting().title, kind: 'christmas' }];
  const [slides, setSlides] = useState<Slide[]>(() => (festive ? christmasOnly() : buildSlides(media, mediaOnly)));
  useEffect(() => {
    const on = christmasSlideOn(Date.now(), document.cookie.split('; ').includes(`${PREVIEW_COOKIE}=1`));
    if (on && !festive) setSlides(christmasOnly());
    if (!on && festive) setSlides(buildSlides(media, mediaOnly));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);

  // Let the global navigation know when the carousel is showing white-background shop products.
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('flokefama:hero-slide', { detail: { light: slides[index].kind === 'products' || slides[index].kind === 'christmas' } }));
  }, [index, slides]);
  const touch = useRef<number | null>(null);
  const go = useCallback((i: number) => setIndex((i + slides.length) % slides.length), [slides.length]);
  // A slide the visitor chose (arrows, keys, swipe) is read out by screen readers; the automatic changes aren't, so
  // they don't interrupt (WAI-ARIA carousel pattern)
  const [announce, setAnnounce] = useState('');
  const choose = useCallback(
    (i: number) => {
      const n = (i + slides.length) % slides.length;
      setIndex(n);
      setAnnounce(`Slide ${n + 1} of ${slides.length}: ${slides[n].label}`);
    },
    [slides],
  );

  // Dark on the white product slides, white over the photos
  const arrow = cn(
    // On phones they sit in the bottom corners, clear of the text
    'absolute bottom-2 z-10 grid size-12 place-items-center transition-opacity hover:opacity-75 md:bottom-auto md:top-1/2 md:-translate-y-1/2',
    slides[index].kind === 'products' || slides[index].kind === 'christmas' ? 'text-ink' : 'text-white drop-shadow-[0_1px_6px_rgb(0_0_0/0.5)]',
  );

  // Move on after a while, unless the hero is held (hovered or focused) or the visitor asked for less motion
  useEffect(() => {
    if (held || slides.length < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // A video slide moves on when the video ends (see MediaSlide); give it longer in case that never fires
    const t = setTimeout(() => go(index + 1), (slides[index].kind === 'media' && slides[index].m.kind === 'video' ? 45 : slides[index].kind === 'christmas' ? 20 : SECONDS) * 1000);
    return () => clearTimeout(t);
  }, [index, held, go, slides]);

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Flokefama and the equipment we supply"
      className="relative flex w-full flex-1 flex-col lg:min-h-0"
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      // The arrow keys move between slides while anything in the hero has the keyboard
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          choose(index + (e.key === 'ArrowRight' ? 1 : -1));
        }
      }}
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touch.current === null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        if (Math.abs(dx) > 50) choose(index + (dx < 0 ? 1 : -1));
        touch.current = null;
      }}
    >
      <p aria-live="polite" aria-atomic="true" className="sr-only">
        {announce}
      </p>
      {/* All slides share one cell, so the hero keeps the height of the tallest; only the current one shows */}
      <div className="grid flex-1 lg:min-h-0">
        {slides.map((s, i) => {
          const on = i === index;
          return (
            <div
              key={s.key}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${slides.length}: ${s.label}`}
              aria-hidden={!on || undefined}
              inert={!on}
              className={cn(
                'col-start-1 row-start-1 flex items-center transition-opacity duration-700 ease-out-expo motion-reduce:transition-none',
                on ? 'opacity-100' : 'pointer-events-none opacity-0',
              )}
            >
              {s.kind === 'intro' ? intro : s.kind === 'christmas' ? <ChristmasSlide /> : s.kind === 'media' ? <MediaSlide m={s.m} n={i + 1} total={slides.length} on={on} onEnd={() => !held && go(i + 1)} /> : s.kind === 'placeholder' ? <PlaceholderSlide video={s.video} n={i + 1} total={slides.length} /> : s.kind === 'equipment' ? <EquipmentSlide e={s.e} n={i + 1} total={slides.length} priority={i === 1} /> : <ProductsSlide pair={s.pair} />}
            </div>
          );
        })}
      </div>

      {/* Previous and next: bold chevrons at the left and right edges; the first slide has only the one to the right */}
      {index > 0 && slides.length > 1 && (
        <button type="button" onClick={() => choose(index - 1)} aria-label="Previous slide" className={cn(arrow, 'left-1 md:left-4')}>
          <Chevron className="rotate-90" />
        </button>
      )}
      {slides.length > 1 && (
        <button type="button" onClick={() => choose(index + 1)} aria-label="Next slide" className={cn(arrow, 'right-1 md:right-4')}>
          <Chevron className="-rotate-90" />
        </button>
      )}
    </div>
  );
}

/**
 * One piece of equipment: its photo fills the whole hero, under the menu bar too, darkened towards the foot where a
 * small caption sits centred.
 */
function EquipmentSlide({ e, n, total, priority }: { e: (typeof equipment)[number]; n: number; total: number; priority: boolean }) {
  return (
    <figure className="flex w-full self-stretch">
      <div aria-hidden className="absolute inset-x-0 bottom-0 -top-28 -z-10">
        <Image src={e.image} alt="" fill priority={priority} sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(0_0_0/0.45)_0%,transparent_22%,transparent_50%,rgb(0_0_0/0.72)_100%)]" />
      </div>
      <figcaption className="mx-auto mt-auto w-full max-w-[1280px] px-5 pb-6 pt-[calc(var(--banner)+7.5rem)] text-center md:px-10 lg:pb-8">
        <span>
          <span className="block text-sm font-medium text-white/75">
            {String(n).padStart(2, '0')} / {String(total).padStart(2, '0')} · {e.group}
          </span>
          <span className="mt-1 block text-[clamp(1.5rem,1.1rem+1.2vw,2.25rem)] font-bold tracking-[-0.02em] text-white [text-shadow:0_2px_14px_rgb(0_0_0/0.35)]">{e.title}</span>
        </span>
        {e.credit && (
          <span className="mt-1 block text-xs text-white/60">
            Photo:{' '}
            <a href={e.credit.source} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-white">
              {e.credit.author}
            </a>
            , {e.credit.license}
          </span>
        )}
      </figcaption>
    </figure>
  );
}

/**
 * An installation photo or video from the engineering department (set in the Studio), filling the hero like the
 * equipment slides. A video plays muted only while its slide shows, then the hero moves on.
 */
function MediaSlide({ m, n, total, on, onEnd }: { m: HeroMedia; n: number; total: number; on: boolean; onEnd: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (on && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      v.currentTime = 0;
      playVideo(v);
    } else v.pause();
  }, [on]);
  return (
    <figure className="flex w-full self-stretch">
      <div aria-hidden className="absolute inset-x-0 bottom-0 -top-28 -z-10 bg-black">
        {m.kind === 'video' ? (
          <video ref={video} src={on ? m.src : undefined} poster={m.poster} muted playsInline preload="none" onEnded={onEnd} controlsList="nodownload" disablePictureInPicture className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <Image src={m.src} alt="" fill sizes="100vw" className="object-cover" />
        )}
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(0_0_0/0.45)_0%,transparent_22%,transparent_50%,rgb(0_0_0/0.72)_100%)]" />
      </div>
      <figcaption className="mx-auto mt-auto w-full max-w-[1280px] px-5 pb-6 pt-[calc(var(--banner)+7.5rem)] text-center md:px-10 lg:pb-8">
        <span className="block text-sm font-medium text-white/75">
          {String(n).padStart(2, '0')} / {String(total).padStart(2, '0')} · {m.label || 'Flokefama engineering'}
        </span>
        <span className="mt-1 block text-[clamp(1.5rem,1.1rem+1.2vw,2.25rem)] font-bold tracking-[-0.02em] text-white [text-shadow:0_2px_14px_rgb(0_0_0/0.35)]">{m.caption}</span>
      </figcaption>
    </figure>
  );
}

/** Where an installation video or photo set will go: a frame with a play or camera icon, marked "coming soon". */
function PlaceholderSlide({ video, n, total }: { video: boolean; n: number; total: number }) {
  return (
    <figure className="flex w-full self-stretch">
      <div aria-hidden className="absolute inset-x-0 bottom-0 -top-28 -z-10 bg-[linear-gradient(160deg,#0a5a33_0%,#06482a_55%,#043822_100%)]" />
      <div className="mx-auto flex w-full max-w-[1280px] flex-col items-center justify-center px-5 pb-6 pt-10 text-center md:px-10 lg:pb-8">
        <div className="grid aspect-video w-full max-w-[720px] place-items-center border-2 border-dashed border-white/30 bg-white/[0.06]">
          <span className="flex flex-col items-center gap-3 text-white/80">
            <span className="grid size-20 place-items-center rounded-full bg-white/15 text-3xl text-white md:size-24 md:text-4xl">
              <Icon name={video ? 'fi-rr-play-circle' : 'fi-rr-camera'} />
            </span>
            <span className="text-sm font-semibold uppercase tracking-[0.14em]">{video ? 'Installation video' : 'Installation photos'} · Coming soon</span>
          </span>
        </div>
        <figcaption className="mt-6">
          <span className="block text-sm font-medium text-white/75">
            {String(n).padStart(2, '0')} / {String(total).padStart(2, '0')} · Flokefama engineering
          </span>
          <span className="mt-1 block text-[clamp(1.5rem,1.1rem+1.2vw,2.25rem)] font-bold tracking-[-0.02em] text-white">
            {video ? 'Watch our engineers install equipment' : 'Our installations across Ghana'}
          </span>
        </figcaption>
      </div>
    </figure>
  );
}

/**
 * Two products from the shop, large and side by side on white (the white fills the hero below the menu bar), with a
 * thin line between them and a small caption under each.
 */
function ProductsSlide({ pair }: { pair: [Product, Product] }) {
  return (
    <div className="flex w-full self-stretch">
      <div aria-hidden className="absolute inset-0 -z-10 bg-white" />
      <div className="mx-auto grid w-full max-w-[1280px] grid-cols-2 divide-x divide-line px-5 py-8 md:px-10 lg:py-10">
        {pair.map((p) => (
          <Link key={p.slug} href={`/products/${p.slug}`} className="group flex flex-col px-3 md:px-10">
            <span className="relative block h-[300px] sm:h-[340px] lg:h-auto lg:flex-1">
              <Image src={`/images/products/${p.slug}.webp`} alt={p.title} fill sizes="(min-width: 1024px) 560px, 50vw" className="object-contain transition-transform duration-500 group-hover:scale-[1.03]" />
            </span>
            <span className="mt-4 block text-center text-sm">
              <span className="text-ink-3">{p.tag} · </span>
              <span className="font-semibold text-ink group-hover:text-brand-700">{p.title}</span>
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}

/** The Christmas flyer in full on its cream background, with a short greeting and a link to the Christmas page. */
function ChristmasSlide() {
  // Christmas words until 31 December, New Year words from 1 January (lib/christmas.ts)
  const g = greeting();
  return (
    <div className="flex w-full self-stretch">
      <div aria-hidden className="absolute inset-0 -z-10 bg-white" />
      {/* A Christmas tree at the left edge and a garland down the right edge (photos on white), behind the text */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-[8] overflow-hidden">
        <Image src="/images/christmas/tree.webp" alt="" width={1800} height={1800} sizes="(min-width: 1024px) 760px, 360px" className="absolute bottom-0 left-0 hidden h-[72%] w-auto max-w-none [mask-image:linear-gradient(90deg,#000_38%,transparent_56%)] md:block lg:h-[80%]" />
        <Image src="/images/christmas/garland.webp" alt="" width={1125} height={2000} sizes="(min-width: 1024px) 420px, 240px" className="absolute right-0 top-0 hidden h-full w-auto max-w-none [mask-image:linear-gradient(270deg,#000_22%,transparent_40%)] md:block" />
      </div>
      <div className="mx-auto grid w-full max-w-[1280px] items-center gap-6 px-5 py-8 md:px-10 md:pr-20 lg:grid-cols-[1fr_auto] lg:gap-10 lg:py-10 lg:pl-[min(11vw,160px)] lg:pr-[110px]">
        <div className="order-2 text-center lg:order-1 lg:text-left">
          <p className="display text-[clamp(2rem,1.2rem+2.1vw,3.4rem)] leading-[1.06] text-ink">
            <span className="whitespace-nowrap">{g.first}</span> <span className="whitespace-nowrap text-brand-600">from Flokefama</span>
          </p>
          <p className="no-justify mx-auto mt-4 hidden max-w-md text-base leading-relaxed text-ink-2 md:block lg:mx-0">
            {g.short}
          </p>
          <Link href={CHRISTMAS_HREF} className="group mt-5 inline-flex items-center gap-1.5 font-semibold text-brand-700 hover:text-brand-800">
            {g.link} <Icon name="fi-rr-arrow-small-right" className="transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
        <Link href={CHRISTMAS_HREF} aria-label={g.link.replace('Read', 'Open')} style={{ aspectRatio: `${g.flyer.width} / ${g.flyer.height}` }} className="relative order-1 mx-auto block h-[300px] shadow-[0_30px_60px_-30px_rgb(80_55_20/0.45)] sm:h-[360px] lg:order-2 lg:h-[min(48vh,420px)]">
          <Image src={g.flyer.src} alt={g.flyer.alt} fill priority quality={92} sizes="(min-width: 1024px) 720px, 600px" className="object-contain" />
        </Link>
      </div>
    </div>
  );
}

/** The bold chevron of the page headers' scroll cue, pointing down; rotated for previous and next. */
function Chevron({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cn('size-9', className)} fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 9l7 7 7-7" />
    </svg>
  );
}
