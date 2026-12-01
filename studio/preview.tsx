import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useClient, useCurrentUser, type ObjectInputProps } from 'sanity';
import { createPortal } from 'react-dom';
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

/* ---------- One screen: the form on the left, the website on the right (focus mode) ---------- */

const ENTER = 'Enter focus mode (hide navigation)';
const EXIT = 'Exit focus mode (show navigation)';
const FORM_WIDTH = '42vw';

// Always: no "Split pane" button (it opened a second copy of the document, with a second Publish button).
// In focus mode: the Studio's top bar hidden, the document on the left, the website preview on the right.
if (typeof document !== 'undefined' && !document.getElementById('flokefama-studio-css')) {
  const st = document.createElement('style');
  st.id = 'flokefama-studio-css';
  st.textContent = `
    [aria-label="Split pane right"] { display: none !important; }
    html.flokefama-focus [data-testid="studio-navbar"] { display: none !important; }
    html.flokefama-focus [data-flokefama-pane] { position: fixed !important; top: 0 !important; left: 0 !important; bottom: 0 !important; height: 100vh !important; width: ${FORM_WIDTH} !important; min-width: 0 !important; max-width: none !important; z-index: 20; }
  `;
  document.head.appendChild(st);
}

/** The website, showing this document's unpublished changes; follows the page and spot being edited. */
function SitePreview({ doc }: { doc: Doc }) {
  const client = useClient({ apiVersion: '2025-01-01' });
  const user = useCurrentUser();
  const { field, text } = useFocus();
  const path = pathFor(doc, field ?? (doc?._type === 'siteContent' ? firstField() : null));
  const [src, setSrc] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [width, setWidth] = useState<'100%' | '390px'>('100%');
  const frame = useRef<HTMLIFrameElement>(null);
  const shownPath = useRef<string | null>(null);

  // First a one-time secret: the site turns on its preview (draft mode) and opens the page
  useEffect(() => {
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
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once
  }, []);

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

  // A change: reload the page a moment after the last one (once the Studio has saved it)
  const key = JSON.stringify(doc ?? {});
  useEffect(() => {
    if (!shownPath.current) return;
    const t = setTimeout(() => open(path), 2000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- on each change
  }, [key]);

  // The spot being edited: the page scrolls to that text (src/components/preview-focus.tsx on the site)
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

  return (
    <Flex direction="column" style={{ height: '100%' }}>
      <Card padding={2} borderBottom>
        <Flex align="center" gap={2}>
          <Box flex={1} paddingLeft={2}>
            <Text size={1} muted>
              Website preview · changes go live when you press Publish
            </Text>
          </Box>
          <Button mode={width === '100%' ? 'default' : 'ghost'} text="Computer" fontSize={1} padding={2} onClick={() => setWidth('100%')} />
          <Button mode={width === '390px' ? 'default' : 'ghost'} text="Phone" fontSize={1} padding={2} onClick={() => setWidth('390px')} />
        </Flex>
      </Card>
      <Card flex={1} tone="transparent" style={{ display: 'flex', justifyContent: 'center', overflow: 'hidden' }}>
        {error ? (
          <Box padding={4}>
            <Text>The preview couldn’t start: {error}</Text>
          </Box>
        ) : src ? (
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
}

/**
 * Wraps the form of every document shown on the website. The focus mode button (top right of the document) fills
 * the screen with the form on the left and the website on the right; the same button brings the menus back.
 */
export function FormWithPreview(props: ObjectInputProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [focus, setFocus] = useState(false);

  useEffect(() => {
    const pane = ref.current?.closest('[data-testid="document-pane"]') as HTMLElement | null;
    if (!pane) return;
    const check = () => setFocus(Boolean(pane.querySelector(`[aria-label="${EXIT}"]`)));
    const mo = new MutationObserver(check);
    mo.observe(pane, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-label'] });
    check();
    // The same click also makes the browser full screen (and leaving focus mode leaves it)
    const onClick = (e: MouseEvent) => {
      const b = (e.target as Element | null)?.closest('button[aria-label]');
      if (!b || !pane.contains(b)) return;
      const label = b.getAttribute('aria-label');
      if (label === ENTER) document.documentElement.requestFullscreen?.().catch(() => {});
      if (label === EXIT && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
    document.addEventListener('click', onClick, true);
    return () => {
      mo.disconnect();
      document.removeEventListener('click', onClick, true);
    };
  }, []);

  useEffect(() => {
    const pane = ref.current?.closest('[data-testid="document-pane"]') as HTMLElement | null;
    if (!focus || !pane) return;
    pane.setAttribute('data-flokefama-pane', '');
    document.documentElement.classList.add('flokefama-focus');
    return () => {
      pane.removeAttribute('data-flokefama-pane');
      document.documentElement.classList.remove('flokefama-focus');
    };
  }, [focus]);

  const doc = { _type: props.schemaType.name, ...(props.value ?? {}) } as Doc;
  return (
    <div ref={ref}>
      {!focus && (
        <Box marginBottom={4}>
          <Text size={1} muted>
            To see the website beside this form, click the focus mode button ⤢ at the top right.
          </Text>
        </Box>
      )}
      {props.renderDefault(props)}
      {focus &&
        createPortal(
          <Card borderLeft style={{ position: 'fixed', top: 0, right: 0, bottom: 0, left: FORM_WIDTH, zIndex: 20 }}>
            <SitePreview doc={doc} />
          </Card>,
          document.body,
        )}
    </div>
  );
}

/** The document types whose form gets the website beside it. */
export const PREVIEW_TYPES = ['product', 'category', 'article', 'event', 'metric', 'siteContent', 'csrPage'];
