import { Button, Card, Flex, Stack } from '@sanity/ui';

/** Where the Studio's own files are: /studio/static on flokefama.com, /static at flokefama.sanity.studio. */
const base = () => (typeof window !== 'undefined' && window.location.pathname.startsWith('/studio') ? '/studio/static' : '/static');

const PAGES = 4;

/** "How to use the Studio": the team's guide (studio/static/guide.pdf), page by page, with a download link. */
export function GuideView() {
  return (
    <Card height="fill" overflow="auto" tone="transparent">
      <Stack space={4} padding={4} style={{ maxWidth: 860, margin: '0 auto' }}>
        <Flex justify="flex-end">
          <Button as="a" href={`${base()}/guide.pdf`} download="Flokefama - How to update the website.pdf" text="Download PDF" mode="ghost" fontSize={1} padding={2} />
        </Flex>
        {Array.from({ length: PAGES }, (_, i) => (
          <img key={i} src={`${base()}/guide-${i + 1}.png`} alt={`Guide, page ${i + 1}`} style={{ display: 'block', width: '100%', background: '#fff', boxShadow: '0 4px 18px rgba(0,0,0,.12)' }} />
        ))}
      </Stack>
    </Card>
  );
}
