<template>
  <!--
    ui-sdk clears the search text on Escape. The palette closes instead, so its
    dialog has to see that key.
  -->
  <div
    data-slot="command-palette-input"
    class="flex shrink-0 items-center gap-3 border-b border-outline-gray-1 px-4.5 dark:border-outline-gray-2"
  >
    <slot name="prefix">
      <span class="lucide-search size-4 shrink-0 text-ink-gray-6" />
    </slot>
    <CommandInput
      autofocus
      :placeholder="placeholder"
      class="w-full border-none bg-transparent py-3 px-0 text-base leading-tighter text-ink-gray-8 placeholder-ink-gray-4 focus:ring-0"
      v-bind="$attrs"
    >
      <template #render="{ props: field }">
        <input v-bind="withoutEscape(field)" />
      </template>
    </CommandInput>
    <slot name="suffix" />
  </div>
</template>

<script setup lang="ts">
import { CommandInput } from '@ui-sdk/vue/command'
import { useCommandPaletteContext } from './context'
import type { CommandPaletteInputProps } from './types'

defineOptions({ name: 'CommandPaletteInput', inheritAttrs: false })

withDefaults(defineProps<CommandPaletteInputProps>(), {
  placeholder: 'Search',
})

defineSlots<{
  /** Replaces the leading search icon. */
  prefix?: () => any
  /** Trailing content, after the field. */
  suffix?: () => any
}>()

const palette = useCommandPaletteContext()

if (import.meta.env.DEV && !palette) {
  console.warn(
    '[frappe-ui] CommandPaletteInput has to render inside a CommandPalette.',
  )
}

function withoutEscape(field: Record<string, any>) {
  return {
    ...field,
    onKeydown: (event: KeyboardEvent) => {
      if (event.key !== 'Escape') field.onKeydown(event)
    },
  }
}
</script>
