<template>
  <div
    ref="panelRef"
    role="dialog"
    :aria-label="dialogLabel"
    tabindex="-1"
    class="editor-popover border border-outline-gray-2 bg-surface-elevation-2 shadow-2xl outline-none"
    :class="contentClass"
  >
    <slot />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useFocusTrap } from '../composables/useFocusTrap'

/**
 * Shared chrome for editor popups mounted via `useFloatingPopup`
 * (link editor, font-color picker, …). It owns the cross-cutting concerns a
 * floating panel needs — border/background/shadow, `role="dialog"` + label, an
 * enter animation, and a looping focus trap — so each
 * feature only renders its own contents. The corner radius is intentionally NOT
 * owned here: each popup sets its own via `content-class` (e.g. `rounded-5`).
 *
 * It deliberately does NOT handle Escape or scroll-locking: dismissal and
 * scroll policy vary per popup and are owned by the opener (see the link
 * controller's two-stage Escape and scroll lock).
 *
 * Focus trapping is on by default (standalone dialogs like the link/color
 * editors that own focus), but can be turned off for popups that must leave
 * focus in the editor — e.g. suggestion lists, where the user keeps typing to
 * filter. Trapping those would take focus from the editor.
 */
const props = withDefaults(
  defineProps<{
    /** Accessible name announced for the dialog. */
    dialogLabel: string
    /** Layout/spacing classes for the panel body (width, padding, flex, …). */
    contentClass?: string | string[]
    /** Move focus to the first tabbable on open. Defaults `true`. */
    autofocus?: boolean
    /** Keep focus inside the panel (focus trap). Defaults `true`. */
    trapped?: boolean
    /** Loop Tab focus at the panel edges. Defaults `true`. */
    loop?: boolean
  }>(),
  { autofocus: true, trapped: true, loop: true },
)

const panelRef = ref<HTMLElement | null>(null)
// Focus is not restored on close: the popup owner returns it on Escape, and a
// deliberate click outside should keep focus where the user clicked.
useFocusTrap(panelRef, props)
</script>

<style scoped>
.editor-popover {
  animation: editor-popover-in 90ms ease-out;
  transform-origin: center;
}

@keyframes editor-popover-in {
  from {
    opacity: 0;
    transform: scale(0.98);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .editor-popover {
    animation: none;
  }
}
</style>
