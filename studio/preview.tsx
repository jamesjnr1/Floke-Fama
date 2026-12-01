import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useClient, useCurrentUser } from 'sanity';
import { usePaneRouter } from 'sanity/structure';
import { createPreviewSecret } from '@sanity/preview-url-secret/create-secret';
import { Box, Button, Card, Flex, Spinner, Stack, Text } from '@sanity/ui';

/** The website the Preview tab shows. */
export const SITE = 'https://flokefama.com';

type Doc = { _type: string; slug?: { current?: string } } & Record<string, unknown>;

/** Website text & settings: which page each field shows on. Anything not listed is on the home page. */
const SITE_TEXT_PAGE: Record<string, string> = {
  purpose: '/about',
  coreValues: '/about',
  servicesInBrief: '/about',
  ceo: '/about',
  aboutText: '/about',
  photoCeo: '/about',
  photoOffice: '/about',
  engineering: '/services',
  whyChoose: '/services',
  awards: '/awards',
  faqs: '/support',
  supportText: '/support',
  kpone: '/csr',
  csrText: '/csr',
  esgPillars: '/csr',
  eventAlbums: '/events#event-photos',
};
/** Fields shown in the footer (the preview jumps to the bottom of the page). */
const FOOTER = new Set(['contact', 'signInPhones', 'branches', 'technologyPartners', 'clients', 'footerText']);

/** The page on the site where a document (and the field being edited) appears. */
export function pathFor(doc: Doc | null | undefined, field?: string | null): string {
  const slug = doc?.slug?.current;
  switch (doc?._type) {
    case 'product':
      return slug ? `/products/${slug}` : '/products';
    case 'category':
      return slug ? `/products?category=${slug}` : '/products';
    case 'article':
      return slug ? `/news/${slug}` : '/events#news';
    case 'event':
      return slug ? `/events/${slug}` : '/events';
    case 'csrPage':
      return '/csr';
    case 'siteContent':
      return (field && SITE_TEXT_PAGE[field]) || '/';
    default:
      return '/';
  }
}

/* ---------- What is being edited: shared by every pane (the form and the preview are separate panes) ---------- */

type Focus = { field: string | null; text: string };
let focus: Focus = { field: null, text: '' };
const listeners = new Set<() => void>();
const setFocus = (next: Focus) => {
  if (next.field === focus.field && next.text === focus.text) return;
  focus = next;
  listeners.forEach((l) => l());
};

/** The top-level field an element belongs to, from the Studio's `field-<path>` markers. */
function fieldOf(el: Element | null): string | null {
  let name: string | null = null;
  for (let n = el?.closest('[data-testid^="field-"]'); n; n = n.parentElement?.closest('[data-testid^="field-"]') ?? null) {
    name = (n.getAttribute('data-testid') ?? '').slice(6).split(/[.[]/)[0] || name;
  }
  return name;
}

/** The text in the box being edited (for the rich text editor: the paragraph the cursor is in). */
function textOf(el: Element | null): string {
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) return el.value;
  const sel = window.getSelection()?.anchorNode;
  const at = sel ? (sel.nodeType === 1 ? (sel as Element) : sel.parentElement) : null;
  const block = at?.closest('[data-slate-node="element"], [data-block-type], p, li, h2, blockquote');
  return (block?.textContent ?? '').trim();
}

/** The first field of the tab that's open (Website text & settings), when nothing is being typed in. */
function firstField(): string | null {
  const n = document.querySelector('[data-testid^="field-"]');
  return n ? fieldOf(n) : null;
}

let tracking = false;
function track() {
  if (tracking || typeof document === 'undefined') return;
  tracking = true;
  const read = () => {
    const el = document.activeElement;
    const field = fieldOf(el);
    if (field) setFocus({ field, text: textOf(el).slice(0, 200) });
  };
  let t: ReturnType<typeof setTimeout> | undefined;
  const later = () => {
    clearTimeout(t);
    t = setTimeout(read, 400);
  };
  document.addEventListener('focusin', read, true);
  document.addEventListener('input', later, true);
  document.addEventListener('keyup', later, true);
  // Clicking another tab (e.g. About page): follow it
  document.addEventListener(
    'click',
    (e) => {
      if (fieldOf(e.target as Element)) return;
      setTimeout(() => {
        const f = firstField();
        if (f && f !== focus.field) setFocus({ field: f, text: '' });
      }, 300);
    },
    true,
  );
}

function useFocus(): Focus {
  track();
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => focus,
  );
}

/* ---------- Full screen: the Studio's menus and lists hidden, so the form and the preview fill the screen ---------- */

const FOCUS = 'flokefama-full';
function focusStyle() {
  if (document.getElementById(FOCUS)) return;
  const st = document.createElement('style');
  st.id = FOCUS;
  st.textContent = `html.${FOCUS} [data-testid="studio-navbar"], html.${FOCUS} [data-testid="structure-tool-list-pane"], html.${FOCUS} [data-testid="document-list-pane"] { display: none !important; }`;
  document.head.appendChild(st);
}

/* ---------- The Preview tab ---------- */

/**
 * The Preview tab: the real page of the website, with this document's unpublished changes. It goes to the page and
 * the spot you're editing, and reloads a moment after you stop typing. Opened once with a one-time secret (draft mode).
 */
export function PreviewPane(props: { document: { displayed: Doc } }) {
  const doc = props.document.displayed;
  const client = useClient({ apiVersion: '2025-01-01' });
  const user = useCurrentUser();
  const { field, text } = useFocus();
  const path = pathFor(doc, field ?? (doc?._type === 'siteContent' ? firstField() : null));
  const [src, setSrc] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [width, setWidth] = useState<'100%' | '390px'>('100%');
  const [full, setFull] = useState(false);
  const router = usePaneRouter();
  const frame = useRef<HTMLIFrameElement>(null);
  const shownPath = useRef<string | null>(null);
  const ready = Boolean(doc?._type);

  // First (once the document has loaded, so its web address is known): a one-time secret, then the site turns on its
  // preview and opens the page
  useEffect(() => {
    if (!ready || shownPath.current) return;
    let live = true;
    const first = path;
    createPreviewSecret(client, 'flokefama-preview', window.location.href, user?.id)
      .then(({ secret }) => {
        if (!live) return;
        const u = new URL('/api/draft-mode/enable', SITE);
        u.searchParams.set('sanity-preview-secret', secret);
        u.searchParams.set('sanity-preview-pathname', first);
        shownPath.current = first;
        setSrc(u.toString());
      })
      .catch((e: Error) => live && setError(e.message));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the document has loaded
  }, [ready]);

  const open = (p: string) => {
    shownPath.current = p;
    const [page, hash] = p.split('#');
    const u = new URL(page, SITE);
    u.searchParams.set('preview', String(Date.now()));
    setSrc(`${u.toString()}${hash ? `#${hash}` : ''}`);
  };

  // Another page (a different tab or field): go there now
  useEffect(() => {
    if (shownPath.current && path !== shownPath.current) open(path);
  }, [path]);

  // A change to the document: reload the page a moment after the last change
  const key = JSON.stringify(doc ?? {});
  useEffect(() => {
    if (!shownPath.current) return;
    const t = setTimeout(() => open(path), 1500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs on each change of the document
  }, [key]);

  // Show the spot being edited: the page scrolls to that text (src/components/preview-focus.tsx on the site)
  const point = () => {
    const say = text || (field && FOOTER.has(field) ? '__bottom__' : '');
    if (say) frame.current?.contentWindow?.postMessage({ type: 'flokefama-preview-focus', text: say }, SITE);
  };
  useEffect(point, [text, field]);
  useEffect(() => {
    const onReady = (e: MessageEvent) => {
      if (e.origin === SITE && e.data?.type === 'flokefama-preview-ready') point();
    };
    window.addEventListener('message', onReady);
    return () => window.removeEventListener('message', onReady);
  });

  // Full screen: the form and the preview side by side, filling the whole screen (the Studio's menus hidden)
  useEffect(() => {
    const sync = () => {
      const on = Boolean(document.fullscreenElement) || document.documentElement.classList.contains(FOCUS);
      setFull(on);
    };
    const onChange = () => {
      if (!document.fullscreenElement) document.documentElement.classList.remove(FOCUS);
      sync();
    };
    document.addEventListener('fullscreenchange', onChange);
    sync();
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);
  const toggleFull = () => {
    if (full) {
      document.documentElement.classList.remove(FOCUS);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      setFull(false);
      return;
    }
    // Only the preview open: open the form beside it
    if (!router.hasGroupSiblings) {
      const rest = { ...((router.params ?? {}) as Record<string, string>) };
      delete rest.view;
      router.duplicateCurrent({ params: rest });
    }
    focusStyle();
    document.documentElement.classList.add(FOCUS);
    document.documentElement.requestFullscreen?.().catch(() => {});
    setFull(true);
  };

  if (error) {
    return (
      <Card padding={4} tone="critical">
        <Text>The preview couldn’t start: {error}</Text>
      </Card>
    );
  }
  const pane = (
    <Flex direction="column" style={{ height: '100%' }}>
      <Card padding={2} borderBottom>
        <Flex align="center" gap={2} wrap="wrap">
          <Box flex={1} style={{ minWidth: 160 }}>
            <Text size={1} muted>
              Preview of {path} · not on the website until you press Publish
            </Text>
          </Box>
          <Button mode={width === '100%' ? 'default' : 'ghost'} text="Computer" fontSize={1} padding={2} onClick={() => setWidth('100%')} />
          <Button mode={width === '390px' ? 'default' : 'ghost'} text="Phone" fontSize={1} padding={2} onClick={() => setWidth('390px')} />
          <Button mode={full ? 'default' : 'ghost'} tone={full ? 'primary' : 'default'} text={full ? 'Exit full screen' : 'Full screen'} fontSize={1} padding={2} onClick={toggleFull} />
          <Button mode="ghost" text="New tab" fontSize={1} padding={2} as="a" href={new URL(path, SITE).toString()} target="_blank" rel="noopener noreferrer" />
        </Flex>
      </Card>
      <Card flex={1} tone="transparent" style={{ display: 'flex', justifyContent: 'center', overflow: 'hidden' }}>
        {src ? (
          <iframe ref={frame} title="Website preview" src={src} style={{ width, height: '100%', border: 0, background: '#fff' }} />
        ) : (
          <Stack padding={5} space={3}>
            <Spinner />
            <Text size={1} muted>
              Opening the preview…
            </Text>
          </Stack>
        )}
      </Card>
    </Flex>
  );
  return pane;
}
