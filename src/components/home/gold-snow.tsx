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
  size: 10 + rnd() * 9, // px
  fall: 9 + rnd() * 9, // s to cross the hero
  delay: -rnd() * 18, // s, negative so the hero starts already snowing
  sway: 10 + rnd() * 26, // px side to side
  spin: rnd() < 0.5 ? -1 : 1,
  fade: 0.75 + rnd() * 0.25,
}));

/** A six-armed snowflake, drawn in gold. */
function Flake({ size }: { size: number }) {
  return (
    <svg viewBox="-10 -10 20 20" width={size} height={size} aria-hidden>
      <defs>
        <linearGradient id="gold-snow" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffe58a" />
          <stop offset="0.5" stopColor="#f0bd3a" />
          <stop offset="1" stopColor="#c98f17" />
        </linearGradient>
      </defs>
      <g stroke="url(#gold-snow)" strokeWidth="2.1" strokeLinecap="round" fill="none">
        {[0, 60, 120].map((r) => (
          <g key={r} transform={`rotate(${r})`}>
            <path d="M0-9V9" />
            <path d="M-2.6-6.4 0-4.2 2.6-6.4M-2.6 6.4 0 4.2 2.6 6.4" />
          </g>
        ))}
      </g>
    </svg>
  );
}

/**
 * Small gold snowflakes falling over the hero for the holidays. They sit above the slides but never catch a click,
 * and are left out for visitors who ask for less motion. Shown after the page loads, by the visitor's clock, so a
 * cached page still stops the snow on the day.
 */
export function GoldSnow() {
  const [on, setOn] = useState(false);
  useEffect(() => setOn(Date.now() < UNTIL), []);
  if (!on) return null;
  return (
    <div aria-hidden className="gold-snow pointer-events-none absolute inset-0 z-[5] overflow-hidden motion-reduce:hidden">
      <style>{`
        @keyframes gold-snow-fall { from { transform: translate3d(0,-24px,0); } to { transform: translate3d(0,calc(var(--h,100%) + 24px),0); } }
        @keyframes gold-snow-sway { 0%,100% { transform: translateX(calc(var(--sway) * -1)) rotate(0deg); } 50% { transform: translateX(var(--sway)) rotate(calc(var(--spin) * 180deg)); } }
        .gold-snow > span { position:absolute; top:0; height:100%; animation: gold-snow-fall var(--fall) linear var(--delay) infinite; will-change: transform; }
        .gold-snow > span > span { display:block; animation: gold-snow-sway calc(var(--fall) / 2.5) ease-in-out var(--delay) infinite; filter: drop-shadow(0 0 3px rgb(255 205 90 / .75)) drop-shadow(0 1px 1px rgb(120 80 10 / .35)); }
        @media (max-width: 767px) { .gold-snow > span:nth-child(even) { display:none; } }
      `}</style>
      {flakes.map((f) => (
        <span
          key={f.i}
          style={
            {
              left: `${f.left}%`,
              opacity: f.fade,
              '--fall': `${f.fall}s`,
              '--delay': `${f.delay}s`,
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
