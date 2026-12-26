<template>
  <div class="mt-2 grid grid-cols-6 gap-2">
    <Tooltip
      v-for="swatch in swatches"
      :key="swatch.label"
      class="flex"
      :text="swatch.label"
    >
      <UiButton
        type="button"
        :aria-label="swatch.label"
        @click="emit('select', swatch.value)"
      >
        <template #render="{ props: part }">
          <button
            v-bind="part"
            :aria-pressed="swatch.value === active"
            class="flex h-6 w-6 items-center justify-center rounded-1 border text-base focus:outline-none focus-visible:ring focus-visible:ring-outline-gray-3"
            :class="[
              swatch.class,
              variant === 'highlight' ? 'text-ink-gray-9' : '',
              swatch.value === active ? 'ring-2 ring-outline-gray-4' : '',
            ]"
          >
            A
          </button>
        </template>
      </UiButton>
    </Tooltip>
  </div>
</template>

<script setup lang="ts">
import { Button as UiButton } from '@ui-sdk/vue/button'
import Tooltip from '#components/Tooltip/Tooltip.vue'
import type { ColorSwatch } from './swatches'

defineProps<{
  /** Swatches to render (first entry is usually the "Default" / unset swatch). */
  swatches: ColorSwatch[]
  /** The currently-active palette value, or `null` when unset/default. */
  active: string | null
  /** Selects the active-ring affordance and text contrast. */
  variant: 'text' | 'highlight'
}>()

const emit = defineEmits<{
  (e: 'select', value: string | null): void
}>()
</script>
