'use client';

import { useEffect, useState } from 'react';
import { PREVIEW_COOKIE, christmasLive } from '@/lib/christmas';

/** The hat goes on with the other Christmas changes on 25 December and comes off by itself at midnight on 3 January 2027 (Ghana time, GMT). */
const UNTIL = Date.parse('2027-01-03T00:00:00Z');

/**
 * A Santa hat on the logo, for the holidays, flipped so its tip falls to the left. `on="mark"` sits it on the round
 * symbol; `on="wordmark"` on the "F" of FLOKE FAMA, for phones, where the top bar shows the lettering alone. Placed in
 * percent of what it sits on, so it fits every size the logo is drawn at. Shown after the page loads, by the visitor's
 * clock, so a cached page still puts it on and takes it off on the day.
 */
export function ChristmasHat({ on: where = 'mark', className }: { on?: 'mark' | 'wordmark'; className?: string }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const now = Date.now();
    setOn(christmasLive(now, document.cookie.includes(`${PREVIEW_COOKIE}=1`)) && now < UNTIL);
  }, []);
  if (!on) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/images/christmas-hat.webp"
      alt=""
      aria-hidden
      draggable={false}
      className={`pointer-events-none absolute max-w-none select-none drop-shadow-[0_1px_1.5px_rgb(0_0_0/0.35)] ${where === 'mark' ? 'left-[-22%] top-[-46%] w-[82%]' : 'left-[-9%] top-[-62%] w-[14%]'} ${className ?? ''}`}
      style={{ transform: `rotate(${where === 'mark' ? -18 : -16}deg) scaleX(-1)` }}
    />
  );
}
