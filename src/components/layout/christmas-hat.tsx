'use client';

import { useEffect, useState } from 'react';

/** The hat comes off by itself at midnight on 3 January 2027 (Ghana time, GMT). */
const UNTIL = Date.parse('2027-01-03T00:00:00Z');

/**
 * A Santa hat on the logo, for the holidays, flipped so its tip falls to the left. `on="mark"` sits it on the round
 * symbol; `on="wordmark"` on the "F" of FLOKE FAMA, for phones, where the top bar shows the lettering alone. Placed in
 * percent of what it sits on, so it fits every size the logo is drawn at. Shown after the page loads, by the visitor's
 * clock, so a cached page still puts it on and takes it off on the day.
 */
export function ChristmasHat({ on: where = 'mark', className }: { on?: 'mark' | 'wordmark'; className?: string }) {
  // Drawn with the page (so the opening animation shows it from its first frame), then taken off by the visitor's
  // clock once the date has passed, so a cached page still drops it on the day
  const [on, setOn] = useState(true);
  useEffect(() => setOn(Date.now() < UNTIL), []);
  if (!on) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/images/christmas-hat.webp"
      alt=""
      aria-hidden
      draggable={false}
      className={`pointer-events-none absolute max-w-none select-none drop-shadow-[0_1px_1.5px_rgb(0_0_0/0.35)] ${where === 'mark' ? 'left-[-20%] top-[-20%] w-[80%]' : 'left-[-9%] top-[-62%] w-[14%]'} ${className ?? ''}`}
      style={{ transform: `rotate(${where === 'mark' ? -22 : -16}deg) scaleX(-1)` }}
    />
  );
}
