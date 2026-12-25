import { nextTick, watch, type Ref } from 'vue'
import { refElement } from '../AsChild'

/**
 * Moves focus from a search box in the popover back to the trigger on close.
 * ui-sdk leaves this to the caller, because its own input stays in the page.
 * Focus that has already left the popover stays where it is.
 */
export function useTriggerFocusReturn(
  open: Ref<boolean>,
  content: Readonly<Ref<unknown>>,
  trigger: () => HTMLElement | null,
) {
  watch(open, (isOpen) => {
    if (isOpen) return
    const hadFocus = refElement(content.value)?.contains(document.activeElement)
    if (hadFocus) nextTick(() => trigger()?.focus({ preventScroll: true }))
  })
}
