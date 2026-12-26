---
'frappe-ui': major
---

Migrate: `--reka-tabs-indicator-size` to `--active-tab-width` and `--active-tab-height`; `--reka-tabs-indicator-position` to `--active-tab-left` and `--active-tab-top`; `data-active` to `data-selected`.

Tabs: the tabs now come from `@ui-sdk/vue` instead of `reka-ui`. Props, slots,
events, the `tab-*` `data-slot` names, `data-state` and `data-disabled` are
unchanged. The root gains `data-slot="tabs"`, the selected trigger and panel
gain `data-selected`, and every part gains `data-activation-direction`. The
indicator's `--reka-tabs-indicator-size` and `--reka-tabs-indicator-position`
variables are now `--active-tab-width`, `--active-tab-height`,
`--active-tab-left` and `--active-tab-top`; it stays in the page, hidden, until
it has `data-visible`. `data-active` and `data-reka-collection-item` are gone
from triggers, generated ids changed, and a disabled trigger has no id. A tab is
now selected on click instead of on mouse down, and calling `focus()` on a
trigger no longer selects it. Choosing the selected tab again no longer emits
`update:modelValue`. Ctrl-click now selects a tab, but Ctrl-click or Cmd-click
on a tab with a `route` only opens the link. A panel is a tab stop only when it
holds nothing focusable. Values are matched as strings inside one list, so do
not use both `1` and `'1'`. Reka's own tab parts no longer work inside `Tabs`.
