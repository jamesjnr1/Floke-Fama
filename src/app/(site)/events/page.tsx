import type { Metadata } from 'next';
import { SitePageHero } from '@/components/layout/site-page-hero';
import { NewsGrid } from '@/components/media/news-grid';
import { Reveal } from '@/components/motion/reveal';
import { EventCards } from '@/components/events/event-cards';
import { getEvents } from '@/lib/data';
import { siteUrl, jsonLdHtml } from '@/lib/utils';
import { PhotoGallery } from '@/components/media/photo-gallery';
import { getSite } from '@/lib/site';

// Re-render daily so events move from Upcoming to Past, and the countdown stays right.
export const revalidate = 86400;

export const metadata: Metadata = {
  title: 'Events & News',
  description: 'Flokefama events, activities and news from the Media Centre: Floke Praise, awards, press, partnerships and community programmes.',
  alternates: { canonical: '/events' },
};

export default async function EventsPage() {
  const events = await getEvents();
  const { eventAlbums } = await getSite();
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = events.filter((e) => e.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  const past = events.filter((e) => e.date < today).sort((a, b) => b.date.localeCompare(a.date));
  const jsonLd = upcoming.map((e) => ({
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: e.title,
    startDate: e.start,
    ...(e.end ? { endDate: e.end } : {}),
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: { '@type': 'Place', name: e.venue, address: { '@type': 'PostalAddress', addressLocality: 'Accra', addressCountry: 'GH' } },
    image: e.image ? [`${siteUrl}${e.image}`] : undefined,
    description: [e.body, e.theme].filter(Boolean).join(' '),
    organizer: { '@type': 'Organization', name: 'Flokefama Company Limited', url: siteUrl },
    ...(e.guests ? { performer: { '@type': 'PerformingGroup', name: e.guests } } : {}),
  }));

  return (
    <>
      <SitePageHero page="events" />

      <section className="bg-canvas section-y">
        <div className="mx-auto max-w-[1280px] px-5 md:px-10">
          <EventCards upcoming={upcoming} past={past} />
        </div>
      </section>

      {/* Event photos: albums added in the Studio (Site content → Events photos); hidden until the first album */}
      {eventAlbums.length > 0 && (
        <section id="event-photos" aria-labelledby="event-photos-title" className="scroll-mt-28 border-t border-line bg-canvas section-y">
          <div className="mx-auto max-w-[1280px] px-5 md:px-10">
            <Reveal>
              <h2 id="event-photos-title" className="display text-[clamp(1.9rem,1.2rem+2.4vw,3.25rem)]">Event photos</h2>
            </Reveal>
            {eventAlbums.map((a) => (
              <div key={a.title} className="mt-10 md:mt-14">
                <h3 className="mb-5 flex flex-wrap items-baseline gap-x-3 text-xl font-semibold tracking-[-0.01em] text-ink">
                  {a.title}
                  {a.date && <span className="text-base font-normal text-ink-3">{new Date(`${a.date}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</span>}
                </h3>
                <PhotoGallery photos={a.photos} label={a.title} />
              </div>
            ))}
          </div>
        </section>
      )}

      <NewsGrid />
      {jsonLd.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }} />}
    </>
  );
}
