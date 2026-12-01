import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { createElement } from 'react';
import type { ObjectInputProps } from 'sanity';
import { FormWithPreview, PREVIEW_TYPES } from './preview';
import { schemaTypes } from './schemas';
import { structure } from './structure';
import { approvalActions } from './approval';
import { FlokefamaMark } from './logo';

// The white (light) look for everyone, once; each person can still change it later (their picture → Appearance)
try {
  if (typeof localStorage !== 'undefined' && !localStorage.getItem('flokefama:light-once')) {
    localStorage.setItem('sanityStudio:ui:colorScheme', 'light');
    localStorage.setItem('flokefama:light-once', '1');
  }
} catch {
  /* private window: the Studio's own default */
}

export default defineConfig({
  name: 'flokefama',
  title: 'Flokefama',
  // The Flokefama mark instead of the plain “F” (Studio top bar and the sanity.io dashboard)
  icon: FlokefamaMark,
  // The existing project (“project-red-field”); override with SANITY_STUDIO_PROJECT_ID if it changes
  projectId: process.env.SANITY_STUDIO_PROJECT_ID!,
  dataset: process.env.SANITY_STUDIO_DATASET ?? 'production',
  // Only the content menu (no query tool), so staff see one simple screen
  plugins: [structureTool({ structure })],
  schema: { types: schemaTypes },
  // No Sanity product news in the corner: staff see only the Flokefama website
  announcements: { enabled: false },
  // Quality check: only approvers publish; everyone else sends their changes for approval (studio/approval.tsx)
  document: {
    actions: approvalActions,
    newDocumentOptions: (prev) => prev.filter((t) => t.templateId !== 'approvalRequest'),
  },
  // The form of each document on the website: focus mode shows the website beside it (studio/preview.tsx)
  form: {
    components: {
      input: (props) => (props.path.length === 0 && PREVIEW_TYPES.includes(props.schemaType.name) ? createElement(FormWithPreview, props as ObjectInputProps) : props.renderDefault(props)),
    },
  },
});
