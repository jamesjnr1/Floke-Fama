'use client';

import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '@/components/ui/icon';
import type { EventPhoto } from '@/lib/types';
import { cn } from '@/lib/utils';

/** How many photos show at first, and how many more each "Load more photos" adds. */
const STEP = 12;

/**
 * Photos from an event: filter pills by part of the day (when the photos have sections in the Studio), then the photos
 * in three columns as tall rounded cards, each with an expand button. Any photo opens a full-screen viewer: arrows, the
 * keyboard (← → Esc) or a swipe move through the photos in view. "Load more photos" adds the next twelve.
 */
export function EventGallery({ photos, title }: { photos: EventPhoto[]; title: string }) {
  const groups = Array.from(new Set(photos.map((p) => p.group?.trim()).filter((g): g is string => !!g)));
  const [group, setGroup] = useState<string | null>(null);
  const [count, setCount] = useState(STEP);
  const [open, setOpen] = useState<number | null>(null);
  const list = group ? photos.filter((p) => p.group?.trim() === group) : photos;
  const shown = list.slice(0, count);
  const alt = (p: EventPhoto, i: number) => p.alt || `${title}, photo ${i + 1}`;

  return (
    <>
      {groups.length > 0 && (
        <div role="group" aria-label="Show photos" className="mb-8 flex flex-wrap gap-2.5">
          {[null, ...groups].map((g) => (
            <button
              key={g ?? 'all'}
              type="button"
              aria-pressed={group === g}
              onClick={() => {
                setGroup(g);
                setCount(STEP);
              }}
              className={cn('rounded-full border px-5 py-2.5 text-[0.9375rem] font-medium transition-colors', group === g ? 'border-brand-600 bg-brand-600 text-white' : 'border-line bg-paper text-ink hover:border-ink/30')}
            >
              {g ?? 'All'}
            </button>
          ))}
        </div>
      )}
      <ul aria-label={`Photos from ${title}`} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
        {shown.map((p, i) => (
          <li key={`${p.src}-${i}`}>
            <button
              type="button"
              onClick={() => setOpen(i)}
              aria-label={`Open photo ${i + 1} of ${list.length}: ${alt(p, i)}`}
              className="group relative block aspect-[4/5] w-full overflow-hidden rounded-[24px] bg-mist"
            >
              <Image src={p.src} alt={alt(p, i)} fill sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw" className="object-cover transition-transform duration-700 ease-out-expo group-hover:scale-[1.03]" />
              <span aria-hidden className="absolute bottom-4 right-4 grid size-11 place-items-center rounded-full bg-white text-lg text-ink shadow-[0_4px_14px_rgb(0_0_0/0.18)] transition-transform group-hover:scale-105">
                <Icon name="fi-rr-expand-arrows" />
              </span>
            </button>
            {p.caption && <p className="mt-2 text-sm leading-snug text-ink-3">{p.caption}</p>}
          </li>
        ))}
      </ul>
      {list.length > shown.length && (
        <div className="mt-10 flex justify-center">
          <button type="button" onClick={() => setCount((c) => c + STEP)} className="rounded-full border border-line bg-paper px-7 py-3.5 text-base font-medium text-ink transition-colors hover:border-ink/30">
            Load more photos
          </button>
        </div>
      )}
      {open !== null && <Viewer photos={list} start={open} title={title} onClose={() => setOpen(null)} />}
    </>
  );
}

/**
 * The full-screen viewer: one photo at a time on black, with its number. Also used by the CSR page's galleries. Drawn
 * straight into the page body, so a section with an animation (which would trap a fixed layer inside it) can't clip it.
 */
export function Viewer({ photos, start, title, onClose }: { photos: EventPhoto[]; start: number; title: string; onClose: () => void }) {
  const [i, setI] = useState(start);
  const go = useCallback((d: number) => setI((x) => (x + d + photos.length) % photos.length), [photos.length]);
  const touch = useRef<number | null>(null);
  const close = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
    };
    const prev = document.activeElement as HTMLElement | null;
    document.addEventListener('keydown', onKey);
    document.documentElement.style.overflow = 'hidden';
    close.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.documentElement.style.overflow = '';
      prev?.focus();
    };
  }, [go, onClose]);

  const p = photos[i];
  const arrow = 'absolute top-1/2 z-10 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-2xl text-white transition hover:bg-white/25';
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${title}: photos`}
      className="fixed inset-0 z-[1000] flex flex-col bg-black"
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touch.current === null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
        touch.current = null;
      }}
    >
      <div className="flex items-center justify-between px-4 py-3 text-sm text-white/80 md:px-6">
        <span>
          {title} · {i + 1} / {photos.length}
        </span>
        <button ref={close} type="button" onClick={onClose} aria-label="Close photos" className="grid size-11 place-items-center rounded-full text-2xl text-white hover:bg-white/15">
          <Icon name="fi-rr-cross-small" />
        </button>
      </div>
      <div className="relative min-h-0 flex-1" onClick={(e) => e.target === e.currentTarget && onClose()}>
        <Image key={p.src} src={p.src} alt={p.alt || `${title}, photo ${i + 1}`} fill sizes="100vw" className="object-contain" priority />
        {photos.length > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} aria-label="Previous photo" className={cn(arrow, 'left-3 md:left-6')}>
              <Icon name="fi-rr-angle-small-right" className="rotate-180" />
            </button>
            <button type="button" onClick={() => go(1)} aria-label="Next photo" className={cn(arrow, 'right-3 md:right-6')}>
              <Icon name="fi-rr-angle-small-right" />
            </button>
          </>
        )}
      </div>
      <div className="h-6" />
    </div>,
    document.body,
  );
}
