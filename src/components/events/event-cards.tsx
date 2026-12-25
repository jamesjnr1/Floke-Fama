'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { Icon } from '@/components/ui/icon';
import type { EventItem } from '@/lib/types';
import { cn } from '@/lib/utils';

const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const ordinal = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`;
/** "24th October 2026" for the date chip, "24 OCT 2026" for the label on the picture. */
const longDay = (iso: string) => {
  const d = new Date(`${iso}T12:00:00Z`);
  return `${ordinal(d.getUTCDate())} ${months[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};
const shortDay = (iso: string) => {
  const d = new Date(`${iso}T12:00:00Z`);
  return `${d.getUTCDate()} ${months[d.getUTCMonth()].slice(0, 3).toUpperCase()} ${d.getUTCFullYear()}`;
};

/**
 * The events list: a title with an Upcoming / Past switch, then one large card per event, with its picture on the
 * left and the label, title, description, date, venue and a "View Event" button on the right. Opens on Upcoming
 * when there is something coming up, otherwise on Past.
 */
export function EventCards({ upcoming, past }: { upcoming: EventItem[]; past: EventItem[] }) {
  const [tab, setTab] = useState<'upcoming' | 'past'>(upcoming.length ? 'upcoming' : 'past');
  const list = tab === 'upcoming' ? upcoming : past;
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="display text-[clamp(2rem,1.4rem+2vw,3rem)] text-ink">Events</h2>
        <div role="tablist" aria-label="Show events" className="inline-flex rounded-full border border-line bg-paper p-1">
          {(['upcoming', 'past'] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={cn('rounded-full px-5 py-2 text-[0.9375rem] font-medium transition-colors md:px-7', tab === t ? 'bg-brand-600 text-white' : 'text-ink-2 hover:text-ink')}
            >
              {t === 'upcoming' ? 'Upcoming' : 'Past'}
            </button>
          ))}
        </div>
      </div>

      {list.length === 0 ? (
        <p className="mt-8 rounded-[28px] border border-line bg-paper p-8 text-ink-3 md:p-10">
          {tab === 'upcoming' ? 'There are no upcoming events right now. New dates are announced here and in the news below.' : 'No past events yet.'}
        </p>
      ) : (
        <ul className="mt-8 space-y-6">
          {list.map((e, i) => {
            const pic = e.cover ?? e.image;
            const when = tab === 'upcoming' ? 'Upcoming event' : 'Past event';
            return (
              <li key={e.id} id={e.id} className="scroll-mt-28">
                <article className="grid gap-6 rounded-[28px] border border-line bg-paper p-4 sm:p-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-center md:gap-10 md:p-8 lg:gap-14">
                  <Link href={`/events/${e.id}`} tabIndex={-1} aria-hidden className="group relative block aspect-[3/2] overflow-hidden rounded-[22px] bg-[linear-gradient(160deg,#0a5a33_0%,#043822_100%)]">
                    {pic && <Image src={pic} alt="" fill priority={i === 0} sizes="(min-width: 768px) 600px, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" />}
                    <span className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full bg-black/70 px-4 py-2 text-[0.75rem] font-medium uppercase tracking-[0.1em] text-white backdrop-blur-sm md:bottom-5 md:left-5">
                      <span aria-hidden className={cn('size-2 rounded-full', tab === 'upcoming' ? 'bg-[#a9d35b]' : 'bg-white/80')} />
                      {when} · {shortDay(e.date)}
                    </span>
                  </Link>
                  <div className="flex min-w-0 flex-col px-1 pb-2 md:px-0 md:pb-0">
                    <p className="text-sm font-medium uppercase tracking-[0.06em] text-brand-600">
                      {when}
                      {e.time ? ` · ${e.time}` : ''}
                    </p>
                    <h3 className="mt-3 text-[clamp(1.6rem,1.2rem+1.3vw,2.5rem)] font-bold leading-[1.1] tracking-[-0.02em] text-ink">{e.title}</h3>
                    <p className="no-justify mt-4 line-clamp-4 text-base leading-relaxed text-ink-2 md:text-[1.0625rem]">{e.body}</p>
                    <div className="mt-6 flex flex-col gap-2 text-[0.9375rem] text-ink-2">
                      <span className="flex items-center gap-2">
                        <Icon name="fi-rr-calendar" className="shrink-0 text-ink-3" /> {longDay(e.date)}
                      </span>
                      {e.venue && (
                        <span className="flex items-center gap-2">
                          <Icon name="fi-rr-marker" className="shrink-0 text-ink-3" /> {e.venue}
                        </span>
                      )}
                    </div>
                    <Link href={`/events/${e.id}`} className="group mt-8 inline-flex items-center justify-center gap-2 rounded-full bg-brand-600 px-6 py-4 text-base font-semibold text-white transition-colors hover:bg-brand-700 md:mt-12">
                      View Event <Icon name="fi-rr-arrow-small-right" className="text-xl transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
