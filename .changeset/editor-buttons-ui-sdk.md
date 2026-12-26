---
'frappe-ui': patch
---

Editor: the toolbar, media, table, image and attachment buttons render through
`@ui-sdk/vue`, so an agent can find and press them. Each button gets a
`data-slot="button"` attribute unless it already sets its own `data-slot`.
Pointer and keyboard handlers stay on the native button, so the editor's
selection and focus behave as before.
