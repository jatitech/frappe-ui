---
'frappe-ui': patch
---

Button: renders its element through `@ui-sdk/vue`, so an agent can find and press it. The element gets a `data-slot="button"` attribute. Props, classes and events are unchanged, and `onClick` now also receives ui-sdk's second `details` argument.
