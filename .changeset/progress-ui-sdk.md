---
'frappe-ui': major
---

Migrate: `[data-state=...]` on Progress to `[data-progressing]` or `[data-complete]`; drop `data-value` and `data-max`.

Progress: the bar now comes from `@ui-sdk/vue` instead of `reka-ui`. Props and
slots are unchanged, but the bar's `data-state`, `data-value` and `data-max`
attributes are gone; style `data-progressing` and `data-complete` instead.
