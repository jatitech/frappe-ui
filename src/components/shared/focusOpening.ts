import { nextTick, onBeforeUnmount } from 'vue'

interface FocusOpeningOptions {
  open: () => void
  /** Milliseconds between the focus and opening. */
  delay?: () => number
  /** Skip focus that comes from a press (a click or a tap). */
  ignorePress?: boolean
  /** Checked at each focus. */
  skip?: () => boolean
}

/**
 * Opens a hover overlay when its trigger gets focus, however it got there.
 * ui-sdk opens on keyboard focus only, so this covers focus that a script moves,
 * like a dialog returning it. Bind `listeners` to the trigger.
 */
export function useFocusOpening(options: FocusOpeningOptions) {
  let timer: ReturnType<typeof setTimeout> | undefined
  let pressed = false
  const clear = () => clearTimeout(timer)
  onBeforeUnmount(clear)

  function onFocus() {
    if ((pressed && options.ignorePress) || options.skip?.()) return
    clear()
    const delay = options.delay?.() ?? 0
    // A trigger can get focus before ui-sdk connects its controller.
    if (delay > 0) timer = setTimeout(options.open, delay)
    else void nextTick(options.open)
  }

  function onPointerdown() {
    pressed = true
    document.addEventListener(
      'pointerup',
      () => setTimeout(() => (pressed = false), 1),
      { once: true },
    )
  }

  return { listeners: { onFocus, onBlur: clear, onPointerdown }, clear }
}
