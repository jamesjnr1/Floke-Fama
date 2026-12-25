import type { Metadata } from 'next';
import Image from 'next/image';
import { EventGallery } from '@/components/events/event-gallery';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Icon } from '@/components/ui/icon';
import { getSite } from '@/lib/site';
import { getEvents } from '@/lib/data';
import { daysUntil, googleCalendarUrl, longDate } from '@/lib/events';
import { siteUrl } from '@/lib/utils';

export const revalidate = 86400;

export async function generateStaticParams() {
  return (await getEvents()).map((e) => ({ id: e.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const e = (await getEvents()).find((x) => x.id === id);
  return e ? { title: e.title, description: e.body, alternates: { canonical: `/events/${e.id}` } } : {};
}

/** One event: everything a guest needs, with the flyer beside it. Upcoming events add calendar, invite and directions. */
export default async function EventPage({ params }: { params: Promise<{ id: string }> }) {
  const { contact } = await getSite();
  const { id } = await params;
  const e = (await getEvents()).find((x) => x.id === id);
  if (!e) notFound();
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = e.date >= today;
  const days = daysUntil(e.date, today);
  const invite = `${contact.whatsapp.replace(/\/\d+$/, '/')}?text=${encodeURIComponent(`${e.title}: ${longDate(e.date)}, ${e.time}, ${e.venue}. ${siteUrl}/events/${e.id}`)}`;
  const directions = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e.venue)}`;

  const pill = 'inline-flex h-12 items-center gap-2 rounded-full px-6 text-base font-medium transition-colors';
  const details: [string, string][] = [
    ['Date', longDate(e.date)],
    ['Time', e.time],
    ['Venue', e.venue],
    ...(e.guests ? ([['Guests', e.guests]] as [string, string][]) : []),
    ...(e.price ? ([['Entry', e.price]] as [string, string][]) : []),
    ...(upcoming ? ([['When', days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `In ${days} days`]] as [string, string][]) : []),
  ];

  return (
    <article className="bg-canvas pb-20 pt-32 md:pb-28 md:pt-40">
      <div className="mx-auto max-w-[1280px] px-5 md:px-10">
        <Link href="/events" className="group inline-flex items-center gap-1.5 text-sm font-medium text-ink-3 hover:text-ink">
          <Icon name="fi-rr-arrow-small-right" className="rotate-180 transition-transform group-hover:-translate-x-0.5" /> All events
        </Link>

        {/* The event: picture on the left, the details on the right (stacked on phones) */}
        <div className="mt-6 grid gap-8 rounded-[28px] border border-line bg-paper p-4 sm:p-6 md:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-14">
          {(e.cover || e.image) && (
            <figure className="relative overflow-hidden rounded-[22px] bg-mist lg:sticky lg:top-[calc(var(--banner)+5.5rem)]">
              <Image src={e.image ?? (e.cover as string)} alt={e.alt ?? ''} width={e.imageWidth ?? 1200} height={e.imageHeight ?? 1200} sizes="(min-width: 1024px) 600px, 100vw" priority className="h-auto w-full" />
            </figure>
          )}
          <div className="min-w-0 px-1 pb-2 lg:px-0 lg:py-2">
            <p className="text-sm font-medium uppercase tracking-[0.06em] text-brand-600">{upcoming ? 'Upcoming event' : 'Past event'}</p>
            <h1 className="mt-3 text-[clamp(2rem,1.3rem+2.4vw,3.25rem)] font-bold leading-[1.08] tracking-[-0.025em] text-ink">{e.title}</h1>
            {e.theme && <p className="mt-3 text-lg italic text-ink-2">{e.theme}</p>}

            <div className="no-justify mt-6 space-y-4 text-base leading-relaxed text-ink-2 md:text-[1.0625rem]">
              <p>{e.body}</p>
              {e.more?.map((m) => <p key={m}>{m}</p>)}
            </div>

            {/* The details: label on the left, the detail on the right */}
            <dl className="mt-8 divide-y divide-line border-y border-line">
              {details.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[6rem_minmax(0,1fr)] gap-4 py-3.5 sm:grid-cols-[7.5rem_minmax(0,1fr)]">
                  <dt className="text-[0.9375rem] text-ink-3">{k}</dt>
                  <dd className="text-[0.9375rem] font-medium text-ink">
                    {v}
                    {k === 'Venue' && (
                      <>
                        {' '}
                        <a href={directions} target="_blank" rel="noopener noreferrer" className="font-medium text-brand-700 underline-offset-2 hover:underline">
                          Directions
                        </a>
                      </>
                    )}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="mt-8 flex flex-wrap gap-2.5">
              {upcoming && (
                <>
                  <a href={googleCalendarUrl(e)} target="_blank" rel="noopener noreferrer" className={`${pill} bg-brand-600 text-white hover:bg-brand-700`}>
                    <Icon name="fi-rr-calendar-plus" /> Add to calendar
                  </a>
                  <a href={`/events/${e.id}/calendar`} download className={`${pill} border border-line bg-paper text-ink hover:border-ink/30`}>
                    Apple / Outlook
                  </a>
                  <a href={invite} target="_blank" rel="noopener noreferrer" className={`${pill} border border-line bg-paper text-ink hover:border-ink/30`}>
                    <Icon name="fi-brands-whatsapp" /> Invite a friend
                  </a>
                </>
              )}
              {!upcoming && e.photos?.length ? (
                <a href="#event-photos" className={`${pill} bg-brand-600 text-white hover:bg-brand-700`}>
                  See the photos <Icon name="fi-rr-arrow-small-right" className="rotate-90" />
                </a>
              ) : null}
            </div>
          </div>
        </div>

        {/* Photos from the event, once there are some */}
        {e.photos?.length ? (
          <section id="event-photos" aria-labelledby="event-photos-title" className="mt-16 scroll-mt-32 md:mt-24">
            <h2 id="event-photos-title" className="mb-8 display text-[clamp(2rem,1.4rem+2vw,3rem)] text-ink">
              Relive the day
            </h2>
            <EventGallery photos={e.photos} title={e.title} />
          </section>
        ) : null}
      </div>
    </article>
  );
}
