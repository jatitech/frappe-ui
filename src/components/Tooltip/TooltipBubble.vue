<script setup lang="ts">
import { TooltipArrow, TooltipContent } from '@ui-sdk/vue/tooltip'
import { usePopupContainer } from '../../composables/usePopupContainer'
import PopupArrow from '../shared/popover/PopupArrow.vue'
import { physicalSide } from '../../utils/document'
import type { TooltipSide } from './types'

/**
 * Renders the styled tooltip popover (content + arrow) so the
 * bubble styling lives in exactly one place. Consumers supply the
 * content via `text` or `#content`, and drop the bubble shell with `bare`.
 *
 * Rendered by `TooltipRoot`, for `<Tooltip>` and for `<Button>`'s tooltip.
 *
 * Internal: not part of the public export surface. Style it from the outside
 * through the `data-slot` hooks, not through class props (P10).
 */
withDefaults(
  defineProps<{
    /** Preferred popover side relative to the trigger. */
    side?: TooltipSide
    /** Distance in px between the trigger and the bubble. */
    offset?: number
    /** Text content when `#content` is not provided. */
    text?: string
    /** Render the content without the bubble shell. The arrow still renders. */
    bare?: boolean
    /** Whether the pointer can rest on the bubble without closing it. */
    hoverable?: boolean
  }>(),
  { side: 'top', offset: 4, bare: false, hoverable: true },
)

const emit = defineEmits<{
  /** The tooltip opened, at once when another was open a moment ago. */
  opened: [instant: boolean]
}>()

const { container } = usePopupContainer()

defineSlots<{
  /** The bubble's content. Takes precedence over `text`. */
  content?: () => any
}>()
</script>

<template>
  <TooltipContent
    v-slot="{ state }"
    :container="container"
    :side="physicalSide(side)"
    :side-offset="offset"
    class="z-[100] overflow-visible"
    :class="{ 'pointer-events-none': !hoverable }"
  >
    <slot v-if="bare" name="content" />
    <div
      v-else
      data-slot="bubble"
      class="rounded-4 bg-surface-gray-10 px-2 py-1 text-xs text-ink-base shadow-xl"
    >
      <slot name="content">{{ text }}</slot>
    </div>
    <TooltipArrow
      class="fill-surface-gray-10"
      @vue:mounted="emit('opened', Boolean(state.instant))"
    >
      <template #render="{ props: part }">
        <PopupArrow v-bind="part" :width="8" :height="4" />
      </template>
    </TooltipArrow>
  </TooltipContent>
</template>
