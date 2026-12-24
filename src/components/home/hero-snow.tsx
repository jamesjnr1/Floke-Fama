'use client';

import { useEffect, useState } from 'react';

/** The snow stops by itself at midnight on 3 January 2027 (Ghana time, GMT), with the Santa hat. */
const UNTIL = Date.parse('2027-01-03T00:00:00Z');

/** How many flakes; phones show every other one. */
const COUNT = 36;

/** A small, steady pseudo-random sequence, so the flakes fall the same way on every visit. */
function seq(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const rnd = seq(2027);
const flakes = Array.from({ length: COUNT }, (_, i) => ({
  i,
  left: rnd() * 100, // % across the hero
  size: 12 + rnd() * 10, // px
  fall: 9 + rnd() * 9, // s to cross the hero
  delay: -rnd() * 18, // s, negative so the hero starts already snowing
  sway: 10 + rnd() * 26, // px side to side
  spin: rnd() < 0.5 ? -1 : 1,
  fade: 0.75 + rnd() * 0.25,
}));

/** One snowflake: the chosen snowflake picture, in white (public/images/snowflake-white.webp). */
function Flake({ size }: { size: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/images/snowflake-white.webp" alt="" width={size} height={size} draggable={false} className="block select-none" />;
}

/**
 * Small white snowflakes falling in the hero for the holidays. Each slide draws its own snow between its background
 * and its text, so the flakes pass behind every word; the flakes follow the page clock, so they carry on smoothly from
 * one slide to the next. They never catch a click, and are left out for visitors who ask for less motion. Shown after
 * the page loads, by the visitor's clock, so a cached page still stops the snow on the day.
 */
export function HeroSnow() {
  // Seconds since the page opened, taken once when this slide's snow appears
  const [t, setT] = useState<number | null>(null);
  useEffect(() => {
    if (Date.now() < UNTIL) setT(performance.now() / 1000);
  }, []);
  if (t === null) return null;
  return (
    <div aria-hidden className="hero-snow pointer-events-none absolute inset-0 -z-[5] overflow-hidden motion-reduce:hidden">
      <style>{`
        @keyframes hero-snow-fall { from { transform: translate3d(0,-24px,0); } to { transform: translate3d(0,calc(var(--h,100%) + 24px),0); } }
        @keyframes hero-snow-sway { 0%,100% { transform: translateX(calc(var(--sway) * -1)) rotate(0deg); } 50% { transform: translateX(var(--sway)) rotate(calc(var(--spin) * 180deg)); } }
        .hero-snow > span { position:absolute; top:0; height:100%; animation: hero-snow-fall var(--fall) linear var(--delay) infinite; will-change: transform; }
        .hero-snow > span > span { display:block; animation: hero-snow-sway calc(var(--fall) / 2.5) ease-in-out var(--delay) infinite; filter: drop-shadow(0 0 1.5px rgb(0 0 0 / .28)) drop-shadow(0 1px 2px rgb(0 0 0 / .18)); }
        @media (max-width: 767px) { .hero-snow > span:nth-child(even) { display:none; } }
      `}</style>
      {flakes.map((f) => (
        <span
          key={f.i}
          style={
            {
              left: `${f.left}%`,
              opacity: f.fade,
              '--fall': `${f.fall}s`,
              '--delay': `${f.delay - t}s`,
              '--sway': `${f.sway}px`,
              '--spin': f.spin,
              '--h': '100%',
            } as React.CSSProperties
          }
        >
          <span>
            <Flake size={f.size} />
          </span>
        </span>
      ))}
    </div>
  );
}
