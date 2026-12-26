<template>
  <CommandGroup>
    <template #render="{ props: group }">
      <div
        v-show="visible"
        v-bind="group"
        data-slot="command-palette-group"
        class="mb-2 mt-4.5 first:mt-3"
      >
        <CommandGroupLabel v-if="label">
          <template #render="{ props: groupLabel }">
            <div
              v-bind="groupLabel"
              data-slot="command-palette-group-label"
              class="mb-2.5 px-4.5 text-base leading-tighter text-ink-gray-5"
            >
              {{ label }}
            </div>
          </template>
        </CommandGroupLabel>
        <slot />
      </div>
    </template>
  </CommandGroup>
</template>

<script setup lang="ts">
import { CommandGroup, CommandGroupLabel } from '@ui-sdk/vue/command'
import { computed } from 'vue'
import {
  provideCommandPaletteGroupContext,
  useCommandPaletteContext,
  useCommandPaletteListContext,
} from './context'
import type { CommandPaletteGroupProps } from './types'

defineOptions({ name: 'CommandPaletteGroup' })

defineProps<CommandPaletteGroupProps>()

defineSlots<{
  /** The group's `CommandPaletteItem`s. */
  default: () => any
}>()

const palette = useCommandPaletteContext()
const list = useCommandPaletteListContext()

if (import.meta.env.DEV && !palette) {
  console.warn(
    '[frappe-ui] CommandPaletteGroup has to render inside a CommandPalette.',
  )
} else if (import.meta.env.DEV && !list) {
  // `CommandPaletteList` is the listbox. Outside it a group has none.
  console.warn(
    '[frappe-ui] CommandPaletteGroup has to render inside a CommandPaletteList.',
  )
}

const id = Symbol('command-palette-group')

provideCommandPaletteGroupContext({ id })

// `v-show`, not `v-if`: the items have to stay mounted to keep their
// registration, and they hide themselves one by one when the query filters
// them out. An empty group is therefore an already-empty box.
const visible = computed(() => palette?.groupHasVisibleItems(id) ?? true)
</script>
