<template>
  <UiButton type="button" @click="$emit('select')">
    <template #render="{ props: part }">
      <button
        v-bind="part"
        :class="[
          'flex w-full items-center whitespace-nowrap rounded-4 px-2 py-1.5 text-sm text-ink-gray-9',
          selected ? 'bg-surface-gray-2' : '',
          itemClass,
        ]"
        @mouseover="$emit('hover')"
      >
        <slot :item="item">
          <span>{{ fallbackLabel }}</span>
        </slot>
      </button>
    </template>
  </UiButton>
</template>

<script setup lang="ts">
import { Button as UiButton } from '@ui-sdk/vue/button'
import { computed, type PropType } from 'vue'
import type { BaseSuggestionItem } from '#molecules/editor/extensions/shared/suggestion-types'

const props = defineProps({
  item: {
    type: Object as PropType<BaseSuggestionItem>,
    required: true,
  },
  selected: {
    type: Boolean,
    default: false,
  },
  itemClass: {
    type: String,
    default: '',
  },
})

defineEmits<{
  (e: 'select'): void
  (e: 'hover'): void
}>()

const fallbackLabel = computed(() => {
  const item = props.item
  return item.display ?? item.label ?? item.title ?? item.name ?? ''
})
</script>
