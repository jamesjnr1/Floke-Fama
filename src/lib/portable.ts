import type { Block, Run } from '@/data/articles';

/**
 * A news article written in the Studio's document editor (Portable Text) as the site's article blocks: headings,
 * paragraphs, quotes and lists (bold, italic, highlight and links kept), photos and videos.
 */
type Span = { _type: string; text?: string; marks?: string[] };
type PtBlock = {
  _type: string;
  style?: string;
  listItem?: string;
  children?: Span[];
  markDefs?: { _key: string; _type: string; href?: string }[];
  src?: string;
  alt?: string;
  width?: number;
  height?: number;
  poster?: string;
  title?: string;
};

const runs = (b: PtBlock): Run[] =>
  (b.children ?? [])
    .filter((c) => c._type === 'span' && c.text)
    .map((c) => {
      const marks = c.marks ?? [];
      const link = b.markDefs?.find((d) => marks.includes(d._key) && d._type === 'link')?.href;
      return { t: c.text!, ...(marks.includes('strong') ? { b: true } : {}), ...(marks.includes('em') ? { i: true } : {}), ...(marks.includes('hl') ? { hl: true } : {}), ...(link ? { href: link } : {}) };
    });

export function fromPortableText(body: PtBlock[]): Block[] {
  const out: Block[] = [];
  for (const b of body) {
    if (b._type === 'block') {
      const r = runs(b);
      if (!r.length) continue;
      if (b.listItem) {
        const type = b.listItem === 'number' ? 'ol' : 'ul';
        const last = out[out.length - 1];
        if (last && last.type === type) last.items.push(r);
        else out.push({ type, items: [r] } as Block);
      } else if (b.style === 'h2' || b.style === 'h3') out.push({ type: 'h', text: r.map((x) => x.t).join('') });
      else if (b.style === 'blockquote') out.push({ type: 'quote', runs: r });
      else out.push({ type: 'p', runs: r });
    } else if (b._type === 'figure' && b.src) {
      out.push({ type: 'img', src: b.src, alt: b.alt ?? '', width: b.width ?? 1200, height: b.height ?? 800 } as Block);
    } else if (b._type === 'video' && b.src) {
      out.push({ type: 'video', src: b.src, poster: b.poster, title: b.title ?? '', width: b.width ?? 1280, height: b.height ?? 720 });
    }
  }
  return out;
}
