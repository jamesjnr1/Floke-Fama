import type { StructureResolver } from 'sanity/structure';
import { ArchiveIcon } from '@sanity/icons/Archive';
import { BarChartIcon } from '@sanity/icons/BarChart';
import { CalendarIcon } from '@sanity/icons/Calendar';
import { ClockIcon } from '@sanity/icons/Clock';
import { ComposeIcon } from '@sanity/icons/Compose';
import { EyeOpenIcon } from '@sanity/icons/EyeOpen';
import { HeartIcon } from '@sanity/icons/Heart';
import { DocumentTextIcon } from '@sanity/icons/DocumentText';
import { PackageIcon } from '@sanity/icons/Package';
import { SparklesIcon } from '@sanity/icons/Sparkles';
import { StarIcon } from '@sanity/icons/Star';
import { TagIcon } from '@sanity/icons/Tag';
import { HelpCircleIcon } from '@sanity/icons/HelpCircle';
import { GuideView } from './guide-view';

/**
 * The Studio's left menu: what staff update most, first. Products, news and events, then the website's text and
 * settings (one form, a tab per page), then the home page figures. Milestones aren't shown on the site, so they're not
 * listed.
 */
export const structure: StructureResolver = (S) =>
  S.list()
    .title('Flokefama website')
    .items([
      S.listItem()
        .title('Products')
        .icon(PackageIcon)
        .child(
          S.list()
            .title('Products')
            .items([
              S.listItem().title('All products (A–Z)').icon(PackageIcon).child(S.documentTypeList('product').title('All products (A–Z)').defaultOrdering([{ field: 'name', direction: 'asc' }])),
              S.listItem().title('Featured').icon(StarIcon).child(S.documentList().title('Featured').filter('_type == "product" && featured == true').defaultOrdering([{ field: 'name', direction: 'asc' }])),
              S.listItem().title('New arrivals').icon(SparklesIcon).child(S.documentList().title('New arrivals').filter('_type == "product" && newArrival == true').defaultOrdering([{ field: 'name', direction: 'asc' }])),
              S.divider(),
              S.documentTypeListItem('category').title('Categories').icon(TagIcon),
            ]),
        ),
      S.listItem().title('News, Blog & Press').icon(DocumentTextIcon).child(S.documentTypeList('article').title('News, Blog & Press (newest first)').defaultOrdering([{ field: 'date', direction: 'desc' }])),
      S.listItem()
        .title('Events')
        .icon(CalendarIcon)
        .child(
          S.list()
            .title('Events')
            .items([
              S.listItem().title('Upcoming').icon(CalendarIcon).child(S.documentList().title('Upcoming').filter('_type == "event" && date >= now()').defaultOrdering([{ field: 'date', direction: 'asc' }])),
              S.listItem().title('Past').icon(ClockIcon).child(S.documentList().title('Past').filter('_type == "event" && date < now()').defaultOrdering([{ field: 'date', direction: 'desc' }])),
              S.divider(),
              S.listItem().title('All events').icon(ArchiveIcon).child(S.documentTypeList('event').title('All events').defaultOrdering([{ field: 'date', direction: 'desc' }])),
            ]),
        ),
      S.divider(),
      S.listItem().title('Website text & settings').icon(ComposeIcon).child(S.document().schemaType('siteContent').documentId('siteContent').title('Website text & settings')),
      S.listItem().title('CSR page').icon(HeartIcon).child(S.document().schemaType('csrPage').documentId('csrPage').title('CSR page')),
      // The first two figures are the home page's big numbers
      S.listItem().title('Home page figures').icon(BarChartIcon).child(S.documentTypeList('metric').title('Home page figures')),
      S.divider(),
      // Changes saved but not live yet: what is waiting to be checked and published (studio/approval.tsx)
      S.listItem().id('waiting').title('Waiting for approval').icon(EyeOpenIcon).child(S.documentList().id('waiting').title('Waiting for approval (not live yet)').filter('_id in path("drafts.**") && _type in $types').params({ types: ['product', 'category', 'article', 'event', 'metric', 'siteContent', 'csrPage'] }).defaultOrdering([{ field: '_updatedAt', direction: 'desc' }])),
      // The team's guide, inside the Studio
      S.listItem().id('guide').title('How to use the Studio').icon(HelpCircleIcon).child(S.component(GuideView).id('guide').title('How to use the Studio')),
    ]);
