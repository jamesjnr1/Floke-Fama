import 'server-only';
import { createClient, type SanityClient } from '@sanity/client';

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID?.trim();
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET?.trim() || 'production';

/** Null when Sanity is not configured, so callers fall back to seed data. */
export const sanity: SanityClient | null = projectId
  ? createClient({
      projectId,
      dataset,
      apiVersion: '2025-01-01',
      // Not the CDN: it can answer a query with a copy up to a minute old, so a webhook refresh right after a
      // publish would store stale content. The website caches every query itself (10 min, cleared by the webhook).
      useCdn: false,
      token: process.env.SANITY_API_READ_TOKEN?.trim() || undefined,
      perspective: 'published',
    })
  : null;

const readToken = process.env.SANITY_API_READ_TOKEN?.trim();
/** Whether the Studio's Preview can show unpublished changes (it needs a read token in SANITY_API_READ_TOKEN). */
export const previewReady = Boolean(sanity && readToken);

/**
 * A Studio query. Normally the published content, cached for `revalidate` seconds (cleared by the publish webhook);
 * in the Studio's Preview (draft mode, app/api/draft-mode) the latest unpublished changes, never cached.
 */
export async function cmsFetch<T>(query: string, params: Record<string, string>, revalidate: number): Promise<T> {
  if (!sanity) throw new Error('Sanity is not configured');
  let draft = false;
  try {
    const { draftMode } = await import('next/headers');
    draft = (await draftMode()).isEnabled;
  } catch {
    // Outside a request (build time): published content
  }
  if (draft && readToken) return sanity.withConfig({ perspective: 'drafts', token: readToken, useCdn: false }).fetch<T>(query, params, { cache: 'no-store' });
  return sanity.fetch<T>(query, params, { next: { revalidate, tags: ['cms'] } });
}

const productFields = `
  "slug": slug.current, "createdAt": _createdAt, name, brand, "category": category->slug.current, summary,
  "image": image.asset->url, "gallery": gallery[].asset->url, highlights, specs[]{label, value}, specsVerified,
  compatibility[]{item, status, note}, documents[]{title, kind, "url": file.asset->url},
  tags, featured, newArrival, types, description, highlightsSource, source
`;

const runs = `runs[]{ t, b, i, hl, href }`;
const articleFields = `
  "slug": slug.current, title, date, "categories": coalesce(categories, []), excerpt, source,
  "image": select(defined(cover.asset) => { "src": cover.asset->url, "alt": coalesce(cover.alt, title), "width": cover.asset->metadata.dimensions.width, "height": cover.asset->metadata.dimensions.height }),
  "body": body[]{
    ...,
    _type == "figure" => { _type, "src": asset->url, alt, "width": asset->metadata.dimensions.width, "height": asset->metadata.dimensions.height },
    _type == "video" => { _type, "src": file.asset->url, "poster": poster.asset->url, title, width, height }
  },
  "blocks": blocks[]{
    _type == "heading" => { "type": "h", text },
    _type == "paragraph" => { "type": "p", ${runs} },
    _type == "quote" => { "type": "quote", ${runs} },
    _type == "list" => { "type": select(ordered == true => "ol", "ul"), "items": items[]{ ${runs} }.runs },
    _type == "figure" => { "type": "img", "src": asset->url, "alt": coalesce(alt, ""), "width": asset->metadata.dimensions.width, "height": asset->metadata.dimensions.height },
    _type == "video" => { "type": "video", "src": file.asset->url, "poster": poster.asset->url, "title": coalesce(title, ""), "width": coalesce(width, 1280), "height": coalesce(height, 720) }
  }
`;

export const queries = {
  categories: `*[_type == "category"] | order(order asc){ "slug": slug.current, title, short, description, icon }`,
  products: `*[_type == "product"] | order(featured desc, name asc){ ${productFields} }`,
  product: `*[_type == "product" && slug.current == $slug][0]{ ${productFields} }`,
  metrics: `*[_type == "metric"] | order(order asc){ label, homeLabel, value, prefix, suffix, caption }`,
  events: `*[_type == "event"] | order(date desc){ "id": slug.current, "createdAt": _createdAt, title, date, start, end, time, venue, body, more, theme, guests, price, "image": image.asset->url, "imageWidth": image.asset->metadata.dimensions.width, "imageHeight": image.asset->metadata.dimensions.height, "alt": image.alt, "cover": cover.asset->url, "photos": photos[defined(asset)]{ "src": asset->url, alt, caption, group } }`,
  // News: Sanity's blocks are mapped back to the site's own article format
  articles: `*[_type == "article"] | order(date desc){ ${articleFields} }`,
  milestones: `*[_type == "milestone"] | order(order asc){ "id": _id, kicker, title, body, date, "image": image.asset->url, icon, href }`,
};
