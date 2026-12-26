---
'frappe-ui': major
---

Migrate: `[data-slot="trigger"]` and `[data-slot="content"]` on Popover and the pickers to `popover-trigger` and `popover-content`; `--reka-*` variables to `--anchor-width` or the ui-sdk names.

Overlays: Popover, HoverCard, Tooltip, Dialog, BottomSheet, Dropdown,
ContextMenu, Select, Combobox, MultiSelect, TimePicker, Accordion,
MultiEmailInput, IconPicker and ThemeSwitcher now come from `@ui-sdk/vue`
instead of `reka-ui`. Props, slots and events are unchanged, except that
`TooltipProvider` ignores `skipDelay`.

Update any selector that matches an old `data-slot`. `trigger`, `content` and
`arrow` are now `popover-trigger`, `popover-content` and `popover-arrow` on
Popover and the date and time pickers, `hover-card-*` on HoverCard and
`tooltip-*` on Tooltip. Dropdown and ContextMenu use `menu-content`,
`menu-item`, `menu-trigger` and `menu-context-trigger`. Select uses
`select-trigger`, `select-content` and `select-item`. Combobox and MultiSelect
use `combobox-trigger`, `combobox-content` and `combobox-item`, and
MultiEmailInput uses the last two. Dialog and BottomSheet use `dialog-content`.
Accordion uses `accordion`, `accordion-item`, `accordion-trigger` and
`accordion-panel`. ThemeSwitcher uses `radio-group` and `radio`. An element you
pass as a trigger keeps its own `data-slot`. `content-body`, `group`,
`group-label`, `input`, `chevron`, `search`, `loading`, `empty`, `footer`,
`control`, `tag` and `item-*` are unchanged. The `--reka-*` variables and
`data-reka-*` attributes are gone; use `--anchor-width` for the trigger's width.

Every overlay now opens in the browser's top layer, so a `z-index` on the page
cannot lift anything above it, and the page behind a Dialog or BottomSheet is
inert. An element of your own on `<body>` is covered by an open dialog and takes
no clicks. Escape closes only the top overlay. Parts imported from `reka-ui` no
longer work inside these components.

Also changed: a press outside a HoverCard closes it. ContextMenu follows changes
to its `open` model. Select opens beside its trigger when nothing is selected or
the page has no room, and its hidden native select is rendered outside a form
too. Option values `1` and `'1'` are different options in Select and Combobox.
Combobox and MultiSelect announce only the empty text to screen readers. Arrow
keys reach the options of IconPicker, and Left in an empty MultiEmailInput moves
focus to the chips. A Dialog leaves focus where the action that closed it put
it.

CommandPalette: the highlighted row now has `aria-selected="true"`, which the palette used to hide. Disabled rows cannot be picked, and Home and End move the caret.
