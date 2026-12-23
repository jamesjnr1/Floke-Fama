'use client';

import { useEffect, useState } from 'react';

/** The hat comes off by itself at midnight on 3 January 2027 (Ghana time, GMT). */
const UNTIL = Date.parse('2027-01-03T00:00:00Z');

/**
 * A Santa hat on the last "A" of the FLOKE FAMA wordmark, for the holidays. Placed in percent of the wordmark, so it
 * fits every size the logo is drawn at. Shown after the page loads, by the visitor's clock, so a cached page still
 * drops it on the day.
 */
export function ChristmasHat() {
  const [on, setOn] = useState(false);
  useEffect(() => setOn(Date.now() < UNTIL), []);
  if (!on) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/images/christmas-hat.webp"
      alt=""
      aria-hidden
      draggable={false}
      className="pointer-events-none absolute left-[89.5%] top-[-34%] w-[16%] max-w-none rotate-[12deg] select-none drop-shadow-[0_1px_1.5px_rgb(0_0_0/0.35)]"
    />
  );
}
