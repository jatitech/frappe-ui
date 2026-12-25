<template>
  <CommandList :aria-label="palette?.title.value">
    <template #render="{ props: list }">
      <div
        ref="listEl"
        v-bind="list"
        data-slot="command-palette-list"
        class="min-h-0 overflow-y-auto overscroll-contain focus-visible:outline-none"
      >
        <slot />
      </div>
    </template>
  </CommandList>
</template>

<script setup lang="ts">
import { CommandList } from '@ui-sdk/vue/command'
import { onUnmounted, useTemplateRef, watch } from 'vue'
import {
  provideCommandPaletteListContext,
  useCommandPaletteContext,
} from './context'

defineOptions({ name: 'CommandPaletteList' })

defineSlots<{
  /**
   * The palette's groups and items. This element is the listbox itself, and a
   * listbox owns options and groups only, so anything else belongs outside it.
   */
  default: () => any
}>()

const palette = useCommandPaletteContext()

if (import.meta.env.DEV && !palette) {
  console.warn(
    '[frappe-ui] CommandPaletteList has to render inside a CommandPalette.',
  )
}

provideCommandPaletteListContext()

// A palette runs commands and selects nothing, so no row is `aria-selected`.
// ui-sdk marks the highlighted row, and writes that to the element itself, past
// anything the row renders.
const listEl = useTemplateRef<HTMLElement>('listEl')
const observer =
  typeof MutationObserver === 'undefined'
    ? null
    : new MutationObserver(clearSelected)

function clearSelected() {
  listEl.value
    ?.querySelectorAll('[aria-selected=true]')
    .forEach((row) => row.setAttribute('aria-selected', 'false'))
}

watch(
  listEl,
  (el) => {
    observer?.disconnect()
    if (!el) return
    clearSelected()
    observer?.observe(el, { attributeFilter: ['aria-selected'], subtree: true })
  },
  { flush: 'post' },
)
onUnmounted(() => observer?.disconnect())
</script>
