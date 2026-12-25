import { bindPersistentLayer } from '@ui-sdk/core'
import type { ObjectDirective } from 'vue'

/**
 * Shows an element above every open dialog and keeps it usable there. A modal
 * dialog sits in the browser's top layer and makes the page inert, so an element
 * on `<body>` that is not a ui-sdk popup would be covered and take no clicks.
 *
 * The browser's own popover box styles are reset inline; the caller still
 * positions the element. Returns a function that undoes it.
 */
export function keepAboveDialogs(
  el: HTMLElement,
  reset: Partial<CSSStyleDeclaration> = {
    inset: 'auto',
    margin: '0',
    padding: '0',
    border: '0',
    overflow: 'visible',
    background: 'none',
    color: 'inherit',
  },
): () => void {
  if (typeof el.showPopover !== 'function') return () => {}
  el.popover = 'manual'
  Object.assign(el.style, reset)
  // A second show has to leave the top layer first to come back on top.
  if (el.matches(':popover-open')) el.hidePopover()
  el.showPopover()
  const release = bindPersistentLayer(el)
  return () => {
    release()
    if (el.isConnected && el.matches(':popover-open')) el.hidePopover()
  }
}

const releases = new WeakMap<HTMLElement, () => void>()

function drop(el: HTMLElement) {
  releases.get(el)?.()
  releases.delete(el)
}

// What a styled element placed with `left` and `top` still has to undo.
const STYLED_RESET = {
  right: 'auto',
  bottom: 'auto',
  margin: '0',
  overflow: 'visible',
  color: 'inherit',
}

function raise(el: HTMLElement, styled = false) {
  drop(el)
  releases.set(el, keepAboveDialogs(el, styled ? STYLED_RESET : undefined))
}

/**
 * `keepAboveDialogs` while the value is true. Put it on an unstyled element
 * around the floating content, because the reset styles are inline. The content
 * positions itself with `fixed`. With `.styled` it goes on the content itself,
 * which then keeps its own padding, border and background.
 */
export const vAboveDialogs: ObjectDirective<HTMLElement, boolean, 'styled'> = {
  mounted(el, { value, modifiers }) {
    if (value) raise(el, modifiers.styled)
  },
  updated(el, { value, oldValue, modifiers }) {
    if (value && !oldValue) raise(el, modifiers.styled)
    else if (!value && oldValue) drop(el)
  },
  beforeUnmount: drop,
}
