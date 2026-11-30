import 'server-only';
import { cache } from 'react';
import { articles as seedArticles, type Article } from '@/data/articles';
import * as seed from '@/data/seed';
import { queries, sanity } from '@/lib/sanity';
import type { Category, EventItem, Metric, Milestone, Product } from '@/lib/types';
import { leadRank } from '@/data/shop-lead';
import { categoryOf, retiredCategorySlugs } from '@/lib/categories';
import { tidyProduct } from '@/lib/product-names';
import { fromPortableText } from '@/lib/portable';

/**
 * Content access layer. Reads from Sanity when configured, otherwise from the seed.
 * Pages are statically generated and revalidated every 10 minutes (ISR), so CMS edits
 * go live without a redeploy.
 */
export const revalidate = 600;

async function fromCms<T>(query: string, fallback: T, params: Record<string, string> = {}): Promise<T> {
  if (!sanity) return fallback;
  try {
    const result = await sanity.fetch<T>(query, params, { next: { revalidate, tags: ['cms'] } });
    return result ?? fallback;
  } catch (error) {
    console.error('[cms] falling back to seed data:', error);
    return fallback;
  }
}

/** The CEO's five categories; the Studio's list until it has been updated to them. */
/**
 * The shop's five categories, in the site's order and with its own photos (the Studio has no category photos). The
 * name, short label, description and icon come from the Studio when it has that category, so they can be edited there.
 */
export const getCategories = cache(async () => {
  const cms = await fromCms<Category[]>(queries.categories, seed.categories);
  return seed.categories.map((c) => {
    const s = cms.find((x) => x.slug === c.slug && !retiredCategorySlugs.includes(x.slug));
    return s ? { ...c, title: s.title || c.title, short: s.short || c.short, description: s.description || c.description, icon: s.icon || c.icon } : c;
  });
});
const recategorise = (p: Product): Product => tidyProduct({ ...p, category: categoryOf(p.slug, p.category) });
// Featured first, then A to Z by the name as shown (the Studio sorts by its own names, some still in the old style)
export const getProducts = cache(async () =>
  (await fromCms<Product[]>(queries.products, seed.products)).map(recategorise).sort((a, b) => leadRank(a.slug) - leadRank(b.slug) || Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || a.name.localeCompare(b.name, 'en', { numeric: true })),
);
export const getMetrics = cache(() => fromCms<Metric[]>(queries.metrics, seed.metrics));
/** News, Blog & Press, newest first. */
// An article written in the Studio's document editor (body) is turned into the site's blocks; older ones keep theirs
export const getArticles = cache(async () =>
  (await fromCms<(Article & { body?: Parameters<typeof fromPortableText>[0] | null })[]>(queries.articles, seedArticles)).map(({ body, ...a }) => (body?.length ? { ...a, blocks: fromPortableText(body) } : a)),
);

/** Events, newest first. */
/** Events from the Studio; an event with no cover or photos there yet keeps the ones added with the site (by its ID). */
export const getEvents = cache(async () => {
  const events = await fromCms<EventItem[]>(queries.events, seed.events);
  return events.map((e) => {
    const own = seed.events.find((x) => x.id === e.id);
    return { ...e, cover: e.cover || own?.cover || null, photos: e.photos?.length ? e.photos : (own?.photos ?? e.photos) };
  });
});
export const getMilestones = cache(() => fromCms<Milestone[]>(queries.milestones, seed.milestones));

export const getProduct = cache(async (slug: string) => {
  const fallback = seed.products.find((p) => p.slug === slug) ?? null;
  const p = await fromCms<Product | null>(queries.product, fallback, { slug });
  return p && recategorise(p);
});

/** The CSR page as set in the Studio (CSR page document); every part is optional and falls back to data/csr.ts. */
type CmsPhoto = { src?: string; alt?: string; caption?: string };
export type CsrCms = {
  introTitle?: string;
  introLead?: string;
  commitments?: { label: string; icon: string; title: string; text: string }[];
  areas?: { title?: string; lead?: string; image?: string }[];
  kpone?: { label?: string; title?: string; text?: string; handedOver?: string; pressOutlet?: string; pressLink?: string; photos?: CmsPhoto[]; video?: string; poster?: string };
  projects?: { key: string; label?: string; title?: string; text?: string; storyLink?: string; parts?: { caption?: string; title?: string; text?: string; points?: string[]; photos?: CmsPhoto[] }[] }[];
  forbes?: { label?: string; title?: string; cover?: string; points?: { title: string; text: string }[] };
};
const photosQ = `photos[defined(asset)]{ "src": asset->url, alt, caption }`;
const csrQuery = `*[_id == "csrPage"][0]{
  introTitle, introLead, commitments[]{ label, icon, title, text }, areas[]{ title, lead, "image": image.asset->url },
  kpone{ label, title, text, handedOver, pressOutlet, pressLink, ${photosQ}, "video": video.asset->url, "poster": videoPoster.asset->url },
  projects[]{ key, label, title, text, storyLink, parts[]{ caption, title, text, points, ${photosQ} } },
  forbes{ label, title, "cover": cover.asset->url, points[]{ title, text } }
}`;
export const getCsrPage = cache(() => fromCms<CsrCms | null>(csrQuery, null));
