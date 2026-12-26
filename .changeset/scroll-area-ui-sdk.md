---
'frappe-ui': major
---

Migrate: `--reka-scroll-area-*` to `--scroll-area-*`; `[data-state=...]` on the scrollbar to `[data-visible]`; `[data-reka-scroll-area-viewport]` to `[data-slot="scroll-area-viewport"]`.

ScrollArea: scrolling now comes from `@ui-sdk/vue` instead of `reka-ui`. Props,
`viewportClass`, the slot, `viewportElement` and the four `scroll-area*`
`data-slot` names are unchanged. The element around the content gains
`data-slot="scroll-area-content"`, and the corner gains
`data-slot="scroll-area-corner"`. The scrollbar's `data-state` is replaced by
`data-visible`, and `data-reka-scroll-area-viewport` and `data-scrollbarimpl`
are gone. Parts gain `data-overflow-x`, `data-overflow-y`, `data-at-*`,
`data-scrolling`, `data-hovering` and `data-dragging` where they apply, the
thumb gains `data-orientation`, and the scrollbars and corner gain
`aria-hidden`. The `--reka-scroll-area-*` variables are now `--scroll-area-*`.
Scrollbars stay in the page, with `display: none` when nothing overflows,
instead of mounting on hover, so the thumb now also shows when the area scrolls
without the pointer over it. The smallest thumb is 16px instead of 18px. Escape
during a thumb drag scrolls back to where the drag started, and pressing the
thumb no longer moves focus or sends a bubbling `pointerdown` to parents. The
root has a `dir` attribute only inside a right-to-left provider; otherwise it
follows the page. Reka's own scroll area parts no longer work inside
`ScrollArea`.
