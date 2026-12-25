---
'frappe-ui': major
---

Migrate: `[data-slot="control"]` on Radio to `[data-slot="radio"]`; `[data-state="checked"]` to `[data-checked]`; `[data-required="true"]` to `[data-required]`.

Radio: the group now comes from `@ui-sdk/vue` instead of `reka-ui`. Props, slots
and events are unchanged. Each radio's `data-slot` is now `radio` instead of
`control`, and its `data-state` is replaced by `data-checked` and
`data-unchecked`. The group gains `data-slot="radio-group"`, and its
`data-required` no longer has a `"true"` value. The hidden native radio
(`data-slot="radio-input"`) is now a sibling after each radio instead of a
child, and is also rendered outside a form. Update any selector that matches
`[data-slot="control"]`, `[data-state="checked"]` or `[data-required="true"]` on
Radio. A click on a radio now also reaches its parent elements, and `Home` and
`End` no longer move focus. Option values are compared as strings, so a model `'1'` now matches an option with the value `1`. Arrow keys on the cross axis no longer scroll the page.
