'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

/**
 * A row of cards. On phones it is a slideshow: one card at a time with the next one peeking in, snapping cleanly,
 * with a "1 / 6" counter and back/next buttons under it. From md up it is the list's own grid (pass the md:/lg: grid
 * classes in className) and the controls are hidden.
 */
export function Slideshow({
  as: Tag = 'ul',
  className,
  label,
  tone = 'light',
  children,
}: {
  as?: 'ul' | 'ol';
  className?: string;
  /** What the cards are, for screen readers (e.g. "Awards"). */
  label: string;
  /** 'dark' when the row sits on a dark background, so the counter and buttons stay readable. */
  tone?: 'light' | 'dark';
  children: ReactNode;
}) {
  const row = useRef<HTMLOListElement & HTMLUListElement>(null);
  const [count, setCount] = useState(0);
  const [index, setIndex] = useState(0);

  // The cards shown on phones (an item hidden on phones, such as closing words, is not a slide)
  const slides = useCallback(() => [...(row.current?.children ?? [])].filter((c) => (c as HTMLElement).offsetWidth > 0) as HTMLElement[], []);

  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const update = () => {
      const s = slides();
      setCount(s.length);
      if (!s.length) return;
      const pad = parseFloat(getComputedStyle(el).scrollPaddingLeft) || 0;
      const at = (c: HTMLElement) => Math.abs(c.offsetLeft - pad - el.scrollLeft);
      let best = 0;
      s.forEach((c, i) => {
        if (at(c) < at(s[best])) best = i;
      });
      // At the very end the last card may not reach the left edge, so count it as reached
      if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 4) best = s.length - 1;
      setIndex(best);
    };
    update();
    el.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      el.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [slides, children]);

  const go = (to: number) => {
    const el = row.current;
    const s = slides();
    if (!el || !s.length) return;
    const i = Math.max(0, Math.min(s.length - 1, to));
    const pad = parseFloat(getComputedStyle(el).scrollPaddingLeft) || 0;
    el.scrollTo({ left: s[i].offsetLeft - pad, behavior: 'smooth' });
  };

  const dark = tone === 'dark';
  const btn = cn(
    'grid size-11 place-items-center rounded-full border transition disabled:pointer-events-none disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400/70',
    dark ? 'border-white/40 text-white hover:border-white hover:bg-white/10' : 'border-line bg-paper text-ink hover:border-brand-600 hover:text-brand-700',
  );

  return (
    <div>
      <Tag ref={row} aria-label={label} className={cn('slideshow', className)}>
        {children}
      </Tag>
      {count > 1 && (
        <div className="mt-5 flex items-center justify-between md:hidden">
          <p className={cn('text-sm font-semibold tabular-nums', dark ? 'text-white' : 'text-ink-2')} aria-live="polite">
            {index + 1} <span className={cn('font-normal', dark ? 'text-white/65' : 'text-ink-3')}>/ {count}</span>
          </p>
          <div className="flex gap-2">
            <button type="button" className={btn} onClick={() => go(index - 1)} disabled={index === 0} aria-label={`Previous: ${label}`}>
              <ChevronLeft className="size-5" aria-hidden />
            </button>
            <button type="button" className={btn} onClick={() => go(index + 1)} disabled={index === count - 1} aria-label={`Next: ${label}`}>
              <ChevronRight className="size-5" aria-hidden />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
