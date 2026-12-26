---
'frappe-ui': major
---

TextInput and Textarea render ui-sdk's Input and Textarea. Their element now has
`data-slot="input"` or `data-slot="textarea"`, where it had
`data-slot="control"`. `data-disabled` and `data-required` are presence
attributes, with no `"true"` value. Update any selector or style that matches
`[data-slot="control"]` on these components. A `data-slot` the caller passes
still wins.
