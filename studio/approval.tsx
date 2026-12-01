import { useState } from 'react';
import { useClient, type DocumentActionComponent, type DocumentActionProps, type DocumentActionsContext } from 'sanity';

/**
 * Quality check before anything goes live. Only the approvers below see Publish (and Unpublish and Delete, which also
 * change the live website). Everyone else gets "Send for approval": their changes stay a draft, which the website never
 * shows, and the approvers get an email with a link to check it (api/revalidate → lib/studio-notify.ts).
 * The lock is in the Studio itself: on Sanity's free plan everyone who can edit is an Administrator.
 */
export const APPROVERS = ['p9SqIvzVq']; // Jonathan James Duah (Sanity user id)

export const isApprover = (ctx: DocumentActionsContext) => Boolean(ctx.currentUser && APPROVERS.includes(ctx.currentUser.id));

/** Actions that change the live website: approvers only. */
const LIVE = new Set(['publish', 'schedule', 'unpublish', 'delete']);

function SendForApproval(props: DocumentActionProps) {
  const client = useClient({ apiVersion: '2025-01-01' });
  const [sent, setSent] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const draft = props.draft as { name?: string; title?: string } | null;
  return {
    label: sent ? 'Sent for approval ✓' : failed ? 'Not sent: try again' : 'Send for approval',
    tone: 'primary',
    disabled: !props.draft || sent,
    title: failed ?? (sent ? 'It goes live once it has been checked and published.' : props.draft ? 'Your changes are saved. Send them to be checked before they go live.' : 'Nothing to send: there are no changes.'),
    onHandle: async () => {
      try {
        await client.create({
          _type: 'approvalRequest',
          docId: props.id,
          docType: props.type,
          title: draft?.name || draft?.title || props.type,
          at: new Date().toISOString(),
        });
        setSent(true);
        setFailed(null);
      } catch (e) {
        setFailed((e as Error).message);
      }
      props.onComplete();
    },
  };
}
(SendForApproval as DocumentActionComponent).action = 'publish';

/** The document actions: unchanged for approvers; Send for approval instead of Publish for everyone else. */
export const approvalActions = (prev: DocumentActionComponent[], ctx: DocumentActionsContext): DocumentActionComponent[] => {
  if (ctx.schemaType === 'approvalRequest') return [];
  if (isApprover(ctx)) return prev;
  return [SendForApproval as DocumentActionComponent, ...prev.filter((a) => !LIVE.has(a.action ?? ''))];
};
