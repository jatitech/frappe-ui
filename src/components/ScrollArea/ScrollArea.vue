<template>
  <ScrollAreaRoot
    ref="root"
    :scroll-hide-delay="scrollHideDelay"
    class="relative overflow-hidden"
  >
    <ScrollAreaViewport
      ref="viewport"
      tabindex="0"
      :class="[
        'h-full w-full [&::-webkit-scrollbar]:hidden',
        // UI SDK scrolls both axes; an axis without a scrollbar must not scroll.
        orientation === 'vertical' && '!overflow-x-hidden',
        orientation === 'horizontal' && '!overflow-y-hidden',
        viewportClass,
      ]"
    >
      <ScrollAreaContent>
        <slot />
      </ScrollAreaContent>
    </ScrollAreaViewport>
    <ScrollBar
      v-if="orientation !== 'horizontal'"
      orientation="vertical"
      :scroll-area="root?.$el"
      :viewport="viewport?.$el"
      :scroll-hide-delay="scrollHideDelay"
    />
    <ScrollBar
      v-if="orientation === 'horizontal' || orientation === 'both'"
      orientation="horizontal"
      :scroll-area="root?.$el"
      :viewport="viewport?.$el"
      :scroll-hide-delay="scrollHideDelay"
    />
    <ScrollAreaCorner />
  </ScrollAreaRoot>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import {
  ScrollArea as ScrollAreaRoot,
  ScrollAreaContent,
  ScrollAreaCorner,
  ScrollAreaViewport,
} from '@ui-sdk/vue/scroll-area'
import ScrollBar from './ScrollBar.vue'
import type { ScrollAreaExposed, ScrollAreaProps } from './types'

withDefaults(defineProps<ScrollAreaProps>(), {
  orientation: 'vertical',
  scrollHideDelay: 600,
})

defineSlots<{
  /** The scrolling content. */
  default?: () => any
}>()

const root = ref<InstanceType<typeof ScrollAreaRoot>>()
const viewport = ref<InstanceType<typeof ScrollAreaViewport>>()

// Expose the actual scrolling element so consumers can drive virtualization
// (e.g. @vueuse useVirtualList) against the real scroll container rather than
// adding a second nested scroller. A getter (not a computed) so the published
// type is a plain, read-only `HTMLElement | null` (see imperative-api.md §2.3).
defineExpose<ScrollAreaExposed>({
  get viewportElement() {
    return viewport.value?.$el ?? null
  },
})
</script>
