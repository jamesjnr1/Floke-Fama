import { cn } from '@/lib/utils';
import Image from 'next/image';
import type { Block, Run } from '@/data/articles';

/** Anchor id for an article heading (used by the "In this article" list). */
export const headingId = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

function Runs({ runs }: { runs: Run[] }) {
  return (
    <>
      {runs.map((r, i) => {
        let node: React.ReactNode = r.t;
        if (r.i) node = <em>{node}</em>;
        if (r.b) node = <strong className="font-semibold text-ink">{node}</strong>;
        if (r.href) node = <a href={r.href} {...(/^https?:/.test(r.href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className="font-medium text-brand-700 underline decoration-brand-300 underline-offset-4 hover:decoration-brand-600">{node}</a>;
        return <span key={i}>{node}</span>;
      })}
    </>
  );
}

/** Renders an article from flokefama.com (text verbatim) with editorial typography. */
type Img = Extract<Block, { type: 'img' }>;
type Item = Block | { type: 'gallery'; imgs: Img[] };

/**
 * Photos that follow one another become one gallery (a grid), so they read as a set rather than one by one. Wide and
 * upright photos make separate galleries, so each keeps its own shape instead of being cropped square.
 */
const tall = (m: { width?: number; height?: number }) => (m.height ?? 0) > (m.width ?? 0);
const group = (blocks: Block[]): Item[] =>
  blocks.reduce<Item[]>((out, b) => {
    const last = out[out.length - 1];
    if (b.type === 'img' && last?.type === 'gallery' && tall(last.imgs[0]) === tall(b)) last.imgs.push(b);
    else if (b.type === 'img' && last?.type === 'img' && tall(last) === tall(b)) out[out.length - 1] = { type: 'gallery', imgs: [last, b] };
    else out.push(b);
    return out;
  }, []);

/** A grid of photos, all cut to one shape: upright when they all are, wide when they all are, square when mixed. */
function Gallery({ imgs }: { imgs: Img[] }) {
  const upright = imgs.every((m) => m.height > m.width);
  const wide = imgs.every((m) => m.width >= m.height);
  // Three wide photos: the first large across the top, the other two side by side under it
  const lead = wide && imgs.length === 3;
  // Five: three across, then the last two centred under them (same size)
  const five = imgs.length === 5;
  const cols = lead || imgs.length === 2 || imgs.length === 4 ? 'grid-cols-2' : five ? 'grid-cols-2 md:grid-cols-6' : 'grid-cols-2 md:grid-cols-3';
  return (
    <div className={cn('!my-10 grid gap-3 last:!mb-0', cols)}>
      {imgs.map((m, i) => (
        <figure key={m.src} className={cn('relative overflow-hidden rounded-lg border border-line bg-mist', upright ? 'aspect-[3/4]' : wide ? 'aspect-[3/2]' : 'aspect-square', lead && i === 0 && 'col-span-2', five && 'md:col-span-2', five && i === 3 && 'md:col-start-2', five && i === 4 && 'max-md:col-start-1 max-md:col-span-2 max-md:mx-auto max-md:w-1/2')}>
          <Image src={m.src} alt={m.alt} fill sizes={lead && i === 0 ? '(min-width: 768px) 900px, 100vw' : '(min-width: 768px) 520px, 50vw'} className="object-cover object-[50%_30%]" />
        </figure>
      ))}
    </div>
  );
}

export function ArticleBody({ blocks }: { blocks: Block[] }) {
  const firstP = blocks.findIndex((b) => b.type === 'p');
  return (
    <div className="text-[1.0625rem] leading-[1.85] text-ink-2 md:text-lg [&>*+*]:mt-6">
      {group(blocks).map((b, i) => {
        switch (b.type) {
          case 'gallery':
            return <Gallery key={i} imgs={b.imgs} />;
          case 'h':
            return (
              <h2 key={i} id={headingId(b.text)} className="!mt-14 scroll-mt-28 text-[1.65rem] font-bold leading-snug tracking-[-0.02em] text-ink">
                {b.text}
              </h2>
            );
          case 'p':
            return i === firstP ? (
              <p key={i} className="text-xl font-normal leading-relaxed text-ink md:text-[1.375rem]"><Runs runs={b.runs} /></p>
            ) : (
              <p key={i}><Runs runs={b.runs} /></p>
            );
          case 'quote':
            return (
              <blockquote key={i} className="!my-10 rounded-3xl bg-midnight px-8 py-7 text-white">
                <span aria-hidden className="block text-5xl font-bold leading-none text-brand-400">“</span>
                <p className="-mt-2 text-xl font-normal leading-relaxed [&_strong]:text-white"><Runs runs={b.runs} /></p>
              </blockquote>
            );
          case 'ul':
            return (
              <ul key={i} className="space-y-3">
                {b.items.map((item, j) => (
                  <li key={j} className="flex gap-3">
                    <span aria-hidden className="mt-[0.7em] size-2 shrink-0 rounded-full bg-brand-500" />
                    <span><Runs runs={item} /></span>
                  </li>
                ))}
              </ul>
            );
          case 'ol':
            return (
              <ol key={i} className="space-y-3">
                {b.items.map((item, j) => (
                  <li key={j} className="flex gap-3">
                    <span aria-hidden className="mt-1 grid size-7 shrink-0 place-items-center rounded-full bg-brand-50 font-mono text-xs font-medium text-brand-700">{j + 1}</span>
                    <span><Runs runs={item} /></span>
                  </li>
                ))}
              </ol>
            );
          case 'img':
            return (
              // Sized to read comfortably: upright photos narrower than wide ones, both centred
              <figure key={i} className={cn('!mx-auto !my-10 overflow-hidden rounded-lg last:!mb-0 border border-line bg-paper', b.height > b.width ? 'max-w-[400px]' : 'max-w-[680px]')}>
                <Image src={b.src} alt={b.alt} width={b.width} height={b.height} sizes="(min-width: 768px) 680px, 100vw" className="h-auto w-full" />
                {b.alt && b.caption !== false && <figcaption className="border-t border-line px-5 py-3 text-sm text-ink-3">{b.alt}</figcaption>}
              </figure>
            );
          case 'video':
            return (
              <figure key={i} className="!my-10 overflow-hidden rounded-lg last:!mb-0 border border-line bg-ink">
                <video controls preload="none" playsInline poster={b.poster} aria-label={b.title} width={b.width} height={b.height} controlsList="nodownload" className="h-auto w-full bg-ink" style={{ aspectRatio: `${b.width} / ${b.height}` }}>
                  <source src={b.src} type="video/mp4" />
                </video>
              </figure>
            );
        }
      })}
    </div>
  );
}
