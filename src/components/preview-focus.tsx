'use client';

import { useEffect } from 'react';

/** Messages only from the Sanity Studio (this site's /studio, flokefama.sanity.studio, or inside sanity.io's dashboard). */
const fromStudio = (origin: string) => origin === window.location.origin || /^https:\/\/([a-z0-9-]+\.)*sanity\.(studio|io)$/.test(origin);

const norm = (s: string) => s.replace(/\s+/g, ' ').trim().toLowerCase();

const shown = (n: Element) => {
  const r = n.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && !/^(SCRIPT|STYLE|NOSCRIPT)$/i.test(n.tagName);
};
const has = (n: Element, snippet: string) => shown(n) && norm(n.textContent ?? '').includes(snippet);

/** The first visible place on the page showing `snippet`: the innermost element that holds all of it. */
function find(snippet: string): HTMLElement | null {
  const main = document.querySelector('main') ?? document.body;
  let el: Element | null = [main, document.body].find((r) => has(r, snippet)) ?? null;
  while (el) {
    const child: Element | undefined = Array.from(el.children).find((c) => has(c, snippet));
    if (!child) break;
    el = child;
  }
  return el && el !== document.body && el !== main ? (el as HTMLElement) : null;
}

/**
 * Only inside the Studio's Preview tab: when you click into a field there, the page scrolls to where that text shows
 * and outlines it in Flokefama red for a moment.
 */
export function PreviewFocus() {
  useEffect(() => {
    if (window.self === window.top) return;
    let last: HTMLElement | null = null;
    const onMessage = (e: MessageEvent) => {
      if (!fromStudio(e.origin) || e.data?.type !== 'flokefama-preview-focus') return;
      const text = norm(String(e.data.text ?? ''));
      if (text === '__bottom__') return window.scrollTo({ top: document.body.scrollHeight });
      if (text.length < 3) return;
      const words = text.split(' ');
      const tries = [text.slice(0, 80), words.slice(0, 6).join(' '), words.slice(0, 3).join(' ')].filter((t) => t.length >= 3);
      let el: HTMLElement | null = null;
      for (const t of tries) if ((el = find(t))) break;
      if (!el) return;
      if (last) last.style.outline = '';
      el.scrollIntoView({ block: 'center' });
      el.style.outline = '2px solid #ED1C24';
      el.style.outlineOffset = '4px';
      last = el;
      setTimeout(() => {
        if (last === el) el.style.outline = '';
      }, 2500);
    };
    window.addEventListener('message', onMessage);
    window.parent.postMessage({ type: 'flokefama-preview-ready' }, '*');
    return () => window.removeEventListener('message', onMessage);
  }, []);
  return null;
}
