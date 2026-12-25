import { bindPersistentLayer } from '@ui-sdk/core'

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
  el.showPopover()
  const release = bindPersistentLayer(el)
  return () => {
    release()
    if (el.isConnected && el.matches(':popover-open')) el.hidePopover()
  }
}
