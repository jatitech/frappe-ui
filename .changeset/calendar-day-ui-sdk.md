---
'frappe-ui': patch
---

CalendarPanel: each day cell renders through `@ui-sdk/vue`, so an agent can pick
a date by its full name. Each cell gets a `data-slot="button"` attribute.
Keyboard navigation, selection and classes are unchanged. Mounting a calendar
takes about twice as long in jsdom, from about 10 ms to about 18 ms.
