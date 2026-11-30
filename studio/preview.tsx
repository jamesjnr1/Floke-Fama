import { useEffect, useMemo, useRef, useState } from 'react';
import { useClient, useCurrentUser } from 'sanity';
import { createPreviewSecret } from '@sanity/preview-url-secret/create-secret';
import { Box, Button, Card, Flex, Spinner, Stack, Text } from '@sanity/ui';

/** The website the Preview tab shows. */
export const SITE = 'https://flokefama.com';

type Doc = { _type: string; slug?: { current?: string } } & Record<string, unknown>;

/** The page on the site where a document appears. */
export function pathFor(doc: Doc | null | undefined): string {
  const slug = doc?.slug?.current;
  switch (doc?._type) {
    case 'product':
      return slug ? `/products/${slug}` : '/products';
    case 'category':
      return '/products';
    case 'article':
      return slug ? `/news/${slug}` : '/events#news';
    case 'event':
      return '/events';
    case 'csrPage':
      return '/csr';
    default:
      return '/';
  }
}

/**
 * The Preview tab: the real page of the website, showing this document's unpublished changes, beside the form. It
 * reloads a moment after you stop typing. Opened once with a one-time secret (draft mode); then the page itself.
 */
export function PreviewPane(props: { document: { displayed: Doc } }) {
  const doc = props.document.displayed;
  const client = useClient({ apiVersion: '2025-01-01' });
  const user = useCurrentUser();
  const [path, setPath] = useState(() => pathFor(doc));
  const [src, setSrc] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [width, setWidth] = useState<'100%' | '390px'>('100%');
  const opened = useRef(false);

  // First (once the document has loaded, so its web address is known): a one-time secret, then the site turns on its
  // preview and opens the page
  const ready = Boolean(doc?._type);
  useEffect(() => {
    if (!ready || opened.current) return;
    let live = true;
    const first = pathFor(doc);
    setPath(first);
    createPreviewSecret(client, 'flokefama-preview', typeof window !== 'undefined' ? window.location.href : '', user?.id)
      .then(({ secret }) => {
        if (!live) return;
        const u = new URL('/api/draft-mode/enable', SITE);
        u.searchParams.set('sanity-preview-secret', secret);
        u.searchParams.set('sanity-preview-pathname', first);
        setSrc(u.toString());
        opened.current = true;
      })
      .catch((e: Error) => live && setError(e.message));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the document has loaded
  }, [ready]);

  // After that: reload the page a moment after the last change (and follow a changed web address)
  const key = useMemo(() => JSON.stringify(doc ?? {}), [doc]);
  useEffect(() => {
    if (!opened.current) return;
    const t = setTimeout(() => {
      const next = pathFor(doc);
      setPath(next);
      const [p, hash] = next.split('#');
      setSrc(`${SITE}${p}?preview=${Date.now()}${hash ? `#${hash}` : ''}`);
    }, 1500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs on each change of the document
  }, [key]);

  if (error) {
    return (
      <Card padding={4} tone="critical">
        <Text>The preview couldn’t start: {error}</Text>
      </Card>
    );
  }
  return (
    <Flex direction="column" style={{ height: '100%' }}>
      <Card padding={2} borderBottom>
        <Flex align="center" gap={2}>
          <Box flex={1}>
            <Text size={1} muted>
              Preview of {path} · unpublished changes show here; press Publish to put them on the website
            </Text>
          </Box>
          <Button mode={width === '100%' ? 'default' : 'ghost'} text="Computer" fontSize={1} padding={2} onClick={() => setWidth('100%')} />
          <Button mode={width === '390px' ? 'default' : 'ghost'} text="Phone" fontSize={1} padding={2} onClick={() => setWidth('390px')} />
          <Button mode="ghost" text="Open in a new tab" fontSize={1} padding={2} as="a" href={new URL(path, SITE).toString()} target="_blank" rel="noopener noreferrer" />
        </Flex>
      </Card>
      <Card flex={1} tone="transparent" style={{ display: 'flex', justifyContent: 'center', overflow: 'hidden' }}>
        {src ? (
          <iframe title="Website preview" src={src} style={{ width, height: '100%', border: 0, background: '#fff' }} />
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
