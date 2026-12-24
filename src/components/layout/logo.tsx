import Link from 'next/link';
import { ChristmasHat } from '@/components/layout/christmas-hat';
import { cn } from '@/lib/utils';

/*
 * The official Flokefama logo, as vector paths taken from the company brochure on flokefama.com
 * (FlokeBroucher.pdf, cover). Exact shapes and colours, so no font is needed: logo green #00703A,
 * red #ED1C24, white.
 */

/** The mark: green disc, white leaf strokes and the red dot. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 52.66 52.66" className={cn('size-8 shrink-0', className)} aria-hidden>
      <path fill="#00703A" fillRule="evenodd" d="M26.33 0C40.87 0 52.66 11.79 52.66 26.33C52.66 40.87 40.87 52.66 26.33 52.66C11.79 52.66 0 40.87 0 26.33C0 11.79 11.79 0 26.33 0" />
      <path fill="#FFFFFF" fillRule="evenodd" d="M30.3 5.99C36.25 11 39.97 17.36 39.95 25.06C39.7 34.3 36.8 38.82 31.76 41.77C30.68 41.46 29.79 39.48 31.31 35.83C32.65 32.61 36.31 30.14 37.26 25.51C38.36 20.16 35.61 13.09 30.3 5.99" />
      <path fill="#ED1C24" fillRule="evenodd" d="M23.57 24.64C25.19 24.11 27.17 25.69 27.98 28.17C28.79 30.65 28.13 33.09 26.5 33.62C24.88 34.15 22.9 32.57 22.09 30.09C21.29 27.61 21.95 25.17 23.57 24.64" />
      <path fill="#FFFFFF" fillRule="evenodd" d="M23.24 10.14C17.5 14.89 13.22 20.17 12.47 25.51C11.17 34.67 13.85 39.35 20.88 42.89C23.5 43.96 25.89 44.18 28.51 44.13C29.74 42.86 29.71 41.66 29.07 41.1C21.39 37.92 16.29 36.4 15.95 26.52C15.81 22.59 17.99 15.98 23.24 10.14" />
    </svg>
  );
}

/** The "FLOKE FAMA" lettering. Uses currentColor so it can be white on dark backgrounds. */
export function LogoWordmark({ className }: { className?: string }) {
  return (
    <span className="relative inline-flex shrink-0">
    <svg viewBox="0 0 246.87 34.51" fill="currentColor" className={cn('h-[19px] w-auto shrink-0', className)} aria-hidden>
      <path d="M17.05 21.87L8 21.87L8 33.36L0 33.36L0 11.03C0 8.15 0.87 5.78 2.6 3.93C4.33 2.08 6.63 1.15 9.51 1.15L17.05 1.15L17.05 8.87L10.8 8.87C9.76 8.87 9.03 9.06 8.62 9.44C8.2 9.83 8 10.48 8 11.4L8 14.43L17.05 14.43L17.05 21.87M38.05 33.36L31.94 33.36C27.99 33.36 25.09 32.55 23.25 30.93C21.41 29.3 20.5 26.65 20.5 22.98L20.5 1.15L28.49 1.15L28.49 22.24C28.49 23.56 28.77 24.46 29.34 24.93C29.91 25.4 30.99 25.64 32.58 25.64L38.05 25.64L38.05 33.36M72.84 17.28C72.84 21.81 71.24 25.72 68.06 29C64.87 32.27 61 33.91 56.43 33.91C51.87 33.91 48 32.28 44.83 29.02C41.66 25.76 40.07 21.84 40.07 17.28C40.07 12.71 41.67 8.79 44.85 5.51C48.04 2.24 51.9 0.6 56.43 0.6C61 0.6 64.87 2.24 68.06 5.51C71.24 8.79 72.84 12.71 72.84 17.28M64.75 17.28C64.75 14.95 63.95 12.95 62.34 11.28C60.73 9.61 58.76 8.78 56.43 8.78C54.13 8.78 52.18 9.61 50.57 11.28C48.96 12.95 48.16 14.95 48.16 17.28C48.16 19.61 48.96 21.6 50.55 23.25C52.14 24.91 54.1 25.73 56.43 25.73C58.79 25.73 60.77 24.91 62.36 23.25C63.95 21.6 64.75 19.61 64.75 17.28M101.88 1.15L97.28 10.62C96.89 11.44 96.44 12.19 95.95 12.87C95.46 13.54 94.89 14.08 94.25 14.48C96.27 15 97.76 15.88 98.71 17.12C99.66 18.36 100.13 19.79 100.13 21.41L100.13 33.36L91.72 33.36L91.72 23.16C91.72 21.6 91.33 20.63 90.55 20.27C89.77 19.9 88.02 19.71 85.29 19.71L85.29 33.36L77.29 33.36L77.29 1.15L85.29 1.15L85.29 12.27C86.09 12.27 86.68 12.17 87.08 11.97C87.48 11.77 87.82 11.38 88.09 10.8L92.69 1.15L101.88 1.15M123.34 33.36L118.79 33.36C114.53 33.36 111.02 31.81 108.24 28.7C105.47 25.59 104.09 21.78 104.09 17.28C104.09 12.71 105.46 8.88 108.22 5.79C110.98 2.7 114.5 1.15 118.79 1.15L123.34 1.15L123.34 8.59C119.66 8.59 117.22 8.89 116.01 9.49C114.8 10.09 113.67 11.52 112.63 13.79L123.34 13.79L123.34 20.77L112.63 20.77C113.67 23.07 114.8 24.5 116.01 25.07C117.22 25.63 119.66 25.92 123.34 25.92L123.34 33.36" />
      <path d="M153.06 22.07L143.67 22.07L143.67 33.99L135.37 33.99L135.37 10.82C135.37 7.83 136.27 5.38 138.07 3.46C139.86 1.53 142.25 0.57 145.24 0.57L153.06 0.57L153.06 8.58L146.58 8.58C145.5 8.58 144.74 8.78 144.31 9.18C143.88 9.57 143.67 10.25 143.67 11.2L143.67 14.35L153.06 14.35L153.06 22.07" />
      <path d="M180.47 33.99L172.13 33.99L172.13 22.36L166.93 22.36L166.93 14.82L172.13 14.82L172.13 11.68C172.13 10.41 171.82 9.4 171.2 8.65C170.58 7.9 169.76 7.53 168.74 7.53C167.69 7.53 166.87 7.9 166.26 8.63C165.66 9.36 165.36 10.38 165.36 11.68L165.36 33.99L157.06 33.99L157.06 12.06C157.06 8.44 158.14 5.52 160.28 3.31C162.43 1.1 165.25 0 168.74 0C172.24 0 175.06 1.11 177.23 3.34C179.39 5.56 180.47 8.47 180.47 12.06L180.47 33.99" />
      <path d="M219.7 33.99L211.78 33.99L210.31 6.77L206.06 30.23C205.84 31.5 205.35 32.52 204.59 33.32C203.82 34.11 202.93 34.51 201.92 34.51C200.87 34.51 199.98 34.13 199.25 33.37C198.52 32.6 198.02 31.56 197.77 30.23L193.67 7.53L192.15 33.99L184.23 33.99L186.9 7.25C187.16 4.64 187.72 2.78 188.59 1.67C189.47 0.56 191.08 0 193.43 0C196.8 0 198.79 2.03 199.39 6.1L201.82 22.21L202.06 22.21L204.49 6.1C205.1 2.03 207.1 0 210.5 0C212.88 0 214.5 0.54 215.36 1.62C216.22 2.7 216.77 4.58 217.03 7.25L219.7 33.99" />
      <path d="M246.87 33.99L238.53 33.99L238.53 22.36L233.33 22.36L233.33 14.82L238.53 14.82L238.53 11.68C238.53 10.41 238.22 9.4 237.6 8.65C236.98 7.9 236.16 7.53 235.14 7.53C234.09 7.53 233.27 7.9 232.66 8.63C232.06 9.36 231.76 10.38 231.76 11.68L231.76 33.99L223.46 33.99L223.46 12.06C223.46 8.44 224.54 5.52 226.68 3.31C228.83 1.1 231.65 0 235.14 0C238.64 0 241.46 1.11 243.63 3.34C245.79 5.56 246.87 8.47 246.87 12.06L246.87 33.99" />
    </svg>
    </span>
  );
}

/**
 * Left Brand Node: mark + lettering. White lettering on dark, logo green on light. markOnPhones={false}: the lettering
 * alone on phones (the top bar, so it does not repeat the home hero's big logo there).
 */
export function Logo({ className, tone = 'dark', markOnPhones = true }: { className?: string; tone?: 'dark' | 'light'; markOnPhones?: boolean }) {
  return (
    <Link href="/" aria-label="Flokefama home" data-intro-target="" className={cn('flex items-center gap-1.5', className)}>
      <span className={cn('relative inline-flex shrink-0', !markOnPhones && 'max-md:hidden')}>
        <LogoMark />
        <ChristmasHat on="mark" />
      </span>
      <span className="relative inline-flex shrink-0">
        <LogoWordmark className={tone === 'dark' ? 'text-white' : 'text-[#00703A]'} />
        {!markOnPhones && <ChristmasHat on="wordmark" className="md:hidden" />}
      </span>
    </Link>
  );
}

/**
 * A portal's logo: the mark, the lettering and the portal's name (CARE for hospitals, SERVICE for engineers), in white.
 * Its size follows --s (1 = the sidebar's size), so the opening can draw the same logo larger and land it exactly on
 * the sidebar's (components/layout/site-intro.tsx). w-fit: its box is the logo itself, never stretched by its parent.
 */
export function PortalLogo({ product, className, target }: { product: string; className?: string; target?: boolean }) {
  return (
    <span data-intro-target={target ? '' : undefined} className={cn('flex w-fit items-center gap-[calc(var(--s,1)*6px)]', className)}>
      <LogoMark className="size-[calc(var(--s,1)*30px)]" />
      <LogoWordmark className="h-[calc(var(--s,1)*15.5px)] text-white" />
      <span className="ml-[calc(var(--s,1)*5px)] text-[length:calc(var(--s,1)*11.5px)] font-semibold uppercase leading-none tracking-[0.16em] text-white/80">{product}</span>
    </span>
  );
}
