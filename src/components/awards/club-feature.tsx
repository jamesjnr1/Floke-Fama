import Image from 'next/image';
import { CountUp } from '@/components/motion/count-up';
import { Reveal } from '@/components/motion/reveal';

/**
 * The Ghana Club 100 2026 result, first on the Awards page: the photo on stage beside a company-green panel with the
 * sector ranking, and the climb (+22 places, No. 49 in 2024 to No. 27 in 2026) as the highlight.
 */
export function ClubFeature() {
  return (
    <section aria-labelledby="club-title" className="bg-paper pt-12 md:pt-16">
      <div className="mx-auto max-w-[1280px] px-5 md:px-10">
        <Reveal>
          <div className="grid overflow-hidden lg:grid-cols-[1.25fr_1fr]">
            <div className="relative aspect-[3/2] lg:aspect-auto lg:min-h-[480px]">
              <Image
                src="/images/news/ghana-club-100-2026-stage-2.webp"
                alt="Flokefama’s CEO receiving the Ghana Club 100 2026 award on stage"
                fill
                priority
                sizes="(min-width: 1024px) 640px, 100vw"
                className="object-cover object-[60%_50%]"
              />
            </div>

            <div className="flex flex-col justify-center bg-brand-600 px-7 py-10 text-white md:px-12 md:py-14 lg:px-14">
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#a9d35b]">Ghana Club 100 · 2026</p>
              <h2 id="club-title" className="mt-4 text-[clamp(1.75rem,1.1rem+2vw,2.75rem)] font-extrabold uppercase leading-[1.05] tracking-[-0.01em] text-white">
                No. 1 in Healthcare &amp; Pharmaceuticals
              </h2>
              <p className="no-justify mt-5 max-w-xl text-lg leading-relaxed text-white/85">
                Ranked No. 27 among Ghana’s top companies at the 22nd Ghana Club 100 Awards.
              </p>

              {/* The climb, emphasised: a large lime +22 with what it means beside it */}
              <div className="mt-9">
                <p className="text-[clamp(4.5rem,3rem+5vw,7rem)] font-extrabold leading-[0.85] tracking-[-0.04em] text-[#a9d35b]">
                  <CountUp value={22} prefix="+" />
                </p>
                <div className="mt-3">
                  <p className="text-2xl font-bold leading-tight text-white">Places up in two years</p>
                  <p className="mt-1.5 text-lg text-white/85">
                    From <span className="font-semibold text-white">No. 49</span> in 2024 to{' '}
                    <span className="font-semibold text-white">No. 27</span> in 2026
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
