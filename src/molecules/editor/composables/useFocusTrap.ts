import { onBeforeUnmount, onMounted, type Ref } from 'vue'

const TABBABLE =
  'a[href], button, input, select, textarea, [contenteditable="true"], [tabindex]'

function tabbables(root: HTMLElement) {
  return Array.from(root.querySelectorAll<HTMLElement>(TABBABLE)).filter(
    (el) =>
      el.tabIndex >= 0 &&
      !el.matches(':disabled') &&
      el.getClientRects().length > 0,
  )
}

/**
 * Focus handling for a floating panel that ui-sdk does not own: it moves focus
 * in on mount, wraps Tab at the edges, and brings focus back when it leaves.
 */
export function useFocusTrap(
  panel: Readonly<Ref<HTMLElement | null>>,
  options: { autofocus: boolean; trapped: boolean; loop: boolean },
) {
  let last: HTMLElement | null = null

  function onKeydown(event: KeyboardEvent) {
    if (event.key !== 'Tab' || !panel.value || !options.loop) return
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const stops = tabbables(panel.value)
    const active = document.activeElement
    const edge = event.shiftKey ? stops[0] : stops.at(-1)
    if (stops.length && active !== edge && active !== panel.value) return
    if (stops.length && active === panel.value && !event.shiftKey) return
    event.preventDefault()
    ;(event.shiftKey ? stops.at(-1) : stops[0])?.focus()
  }

  function onFocusin(event: FocusEvent) {
    const target = event.target as HTMLElement
    if (panel.value?.contains(target)) last = target
    else if (last?.isConnected) last.focus()
  }

  onMounted(() => {
    const el = panel.value
    if (!el) return
    el.addEventListener('keydown', onKeydown)
    if (options.trapped) document.addEventListener('focusin', onFocusin)
    if (options.autofocus) (tabbables(el)[0] ?? el).focus()
  })

  onBeforeUnmount(() => {
    panel.value?.removeEventListener('keydown', onKeydown)
    document.removeEventListener('focusin', onFocusin)
  })
}
