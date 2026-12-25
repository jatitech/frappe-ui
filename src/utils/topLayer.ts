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
export function keepAboveDialogs(el: HTMLElement): () => void {
  if (typeof el.showPopover !== 'function') return () => {}
  el.popover = 'manual'
  Object.assign(el.style, {
    inset: 'auto',
    margin: '0',
    padding: '0',
    border: '0',
    overflow: 'visible',
    background: 'none',
    color: 'inherit',
  })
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

function raise(el: HTMLElement) {
  drop(el)
  releases.set(el, keepAboveDialogs(el))
}

/**
 * `keepAboveDialogs` while the value is true. Put it on an unstyled element
 * around the floating content, because the reset styles are inline. The content
 * positions itself with `fixed`.
 */
export const vAboveDialogs: ObjectDirective<HTMLElement, boolean> = {
  mounted(el, { value }) {
    if (value) raise(el)
  },
  updated(el, { value, oldValue }) {
    if (value && !oldValue) raise(el)
    else if (!value && oldValue) drop(el)
  },
  beforeUnmount: drop,
}
