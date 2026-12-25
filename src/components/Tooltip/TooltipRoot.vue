<script setup lang="ts">
import { inject, mergeProps, onBeforeUnmount, ref } from 'vue'
import {
  Tooltip,
  TooltipTrigger,
  createTooltipController,
} from '@ui-sdk/vue/tooltip'
import { AsChild } from '../shared/AsChild'
import { useFocusOpening } from '../shared/focusOpening'
import TooltipBubble from './TooltipBubble.vue'
import { tooltipGroupKey } from './provider'
import type { TooltipSide } from './types'

/**
 * A ui-sdk tooltip around a trigger that keeps its own element: the slot's
 * first element is the trigger, and the bubble renders only while it is open.
 *
 * Used by `<Tooltip>`, the editor's code block, and `<Button>`, whose `<button>` stays the effective
 * DOM root. Internal: not part of the public export surface.
 */
const props = withDefaults(
  defineProps<{
    text?: string
    side?: TooltipSide
    offset?: number
    bare?: boolean
    /** Ignored inside a `<TooltipProvider>`, which sets one delay for all. */
    hoverDelay?: number
    /** Whether pressing the trigger closes the tooltip. */
    closeOnPress?: boolean
  }>(),
  {
    side: 'top',
    offset: 4,
    bare: false,
    hoverDelay: 700,
    closeOnPress: true,
  },
)

defineSlots<{
  default?: () => any
  /** The bubble's content. Takes precedence over `text`. */
  content?: () => any
}>()

const emit = defineEmits<{ beforeUnmount: [] }>()
onBeforeUnmount(() => emit('beforeUnmount'))

const group = inject(tooltipGroupKey, null)
const controller = createTooltipController()
const open = ref(false)
const state = ref<'closed' | 'delayed-open' | 'instant-open'>('closed')

// Focus opens without a delay too, but ui-sdk calls only a hover that follows
// another tooltip instant.
let fromFocus = false

function onOpenChange(value: boolean, details: { reason: string }) {
  open.value = value
  fromFocus = details.reason === 'trigger-focus'
  if (!value) state.value = 'closed'
}

function onOpened(instant: boolean) {
  state.value = instant || fromFocus ? 'instant-open' : 'delayed-open'
}

// The browser may never send `pointerenter` to a trigger that replaced another
// under the pointer, so the first move over it counts as one.
let hovered = false
function hover(event: PointerEvent, enter?: unknown) {
  if (hovered || event.pointerType === 'touch') return
  hovered = true
  if (typeof enter === 'function') enter(event)
}

const { listeners } = useFocusOpening({
  open: () => {
    if (!open.value) controller.open({ reason: 'trigger-focus' })
  },
  ignorePress: true,
})
</script>

<template>
  <!--
    `description`, always: the trigger names itself, and a name that points at
    the bubble would be gone while the bubble is closed.
  -->
  <Tooltip
    :controller="controller"
    :delay="group?.hoverDelay ?? hoverDelay"
    :disabled="!text && !$slots.content"
    :close-on-press="closeOnPress"
    type="description"
    @open-change="onOpenChange"
  >
    <TooltipTrigger>
      <template #render="{ props: part }">
        <AsChild
          v-bind="mergeProps(part, listeners)"
          :aria-describedby="open ? part['aria-describedby'] : undefined"
          :data-state="state"
          @pointerenter="hover($event)"
          @pointermove="hover($event, part.onPointerenter)"
          @pointerleave="hovered = false"
        >
          <slot />
        </AsChild>
      </template>
    </TooltipTrigger>
    <TooltipBubble
      v-if="open"
      :side="side"
      :offset="offset"
      :text="text"
      :bare="bare"
      :hoverable="!group?.disableHoverableContent"
      @opened="onOpened"
    >
      <template v-if="$slots.content" #content>
        <slot name="content" />
      </template>
    </TooltipBubble>
  </Tooltip>
</template>
