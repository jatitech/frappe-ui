import { defineComponent, h, type Component, type PropType } from 'vue'
import {
  DialogClose as Close,
  DialogDescription as Description,
  DialogTitle as Title,
} from '@ui-sdk/vue/dialog'
import { AsChild } from '../shared/AsChild'

// ui-sdk changes a part's element through a `#render` slot. These parts are
// public, so they keep the `as` and `as-child` props they already had.
function dialogPart(name: string, part: Component) {
  return defineComponent({
    name,
    props: {
      /** The element or component to render. */
      as: [String, Object, Function] as PropType<string | Component>,
      /** Render the child element itself, with no wrapper. */
      asChild: Boolean,
    },
    setup(props, { slots }) {
      return () => {
        if (!props.as && !props.asChild) return h(part, null, slots)
        return h(part, null, {
          render: ({ props: given }: { props: Record<string, unknown> }) =>
            props.asChild
              ? h(AsChild, given, slots)
              : h(props.as as Component, given, slots),
        })
      }
    },
  })
}

export const DialogTitle = dialogPart('DialogTitle', Title)
export const DialogDescription = dialogPart('DialogDescription', Description)
export const DialogClose = dialogPart('DialogClose', Close)
