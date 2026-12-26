---
'frappe-ui': patch
---

Tree expand toggle, DatePicker year and month buttons, the Sidebar section
toggle, and the FunnelChart and PercentageBarChart segments now render their
elements through `@ui-sdk/vue`, so an agent can find and press them. Each
element gets a `data-slot="button"` attribute unless it already sets its own
`data-slot`. Props, classes and events are unchanged.
