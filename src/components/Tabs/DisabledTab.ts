import type { FunctionalComponent } from 'vue'

// ui-sdk's arrow keys stop on a disabled tab, and Tabs skips it. So a disabled
// trigger renders this instead of a `TabsTab`, with the same `render` slot, and
// ui-sdk never sees it.
export const DisabledTab: FunctionalComponent = (_props, { attrs, slots }) =>
  slots.render?.({
    props: {
      ...attrs,
      type: 'button',
      role: 'tab',
      disabled: true,
      tabindex: -1,
      'aria-selected': 'false',
      'data-disabled': '',
    },
  })
DisabledTab.inheritAttrs = false
