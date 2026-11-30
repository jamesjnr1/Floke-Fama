import type { MetadataRoute } from 'next';
import { getArticles, getProducts } from '@/lib/data';
import { withSiteStories } from '@/data/site-stories';
import { siteUrl } from '@/lib/utils';

/** Every public page for search engines: the main pages, each product and each news story (with its date). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, articles] = await Promise.all([getProducts(), getArticles().then(withSiteStories)]);
  return [
    { url: siteUrl, changeFrequency: 'weekly', priority: 1 },
    { url: `${siteUrl}/products`, changeFrequency: 'daily', priority: 0.9 },
    ...['about', 'awards', 'services', 'events', 'csr', 'support'].map((p) => ({ url: `${siteUrl}/${p}`, changeFrequency: 'monthly' as const, priority: 0.8 })),
    ...products.map((p) => ({ url: `${siteUrl}/products/${p.slug}`, changeFrequency: 'weekly' as const, priority: 0.7 })),
    ...articles.map((a) => ({ url: `${siteUrl}/news/${a.slug}`, lastModified: a.date ? new Date(a.date) : undefined, changeFrequency: 'monthly' as const, priority: 0.6 })),
  ];
}
