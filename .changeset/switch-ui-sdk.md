---
'frappe-ui': major
---

Migrate: `[data-slot="control"]` on Switch to `[data-slot="switch"]`; `[data-disabled="true"]` to `[data-disabled]`.

Switch: the control now comes from `@ui-sdk/vue` instead of `reka-ui`. Props, slots and events are unchanged. The control's `data-slot` is now `switch` instead of `control`, and `data-disabled` is now a presence-only attribute with no `"true"` value. Update any selector that matches `[data-slot="control"]` or `[data-disabled="true"]` on Switch.
