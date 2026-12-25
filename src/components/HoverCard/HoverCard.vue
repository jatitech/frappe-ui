<script setup lang="ts">
import { computed, mergeProps, watch } from 'vue'
import {
  HoverCard as HoverCardRoot,
  HoverCardArrow,
  HoverCardContent,
  HoverCardTrigger,
  createHoverCardController,
} from '@ui-sdk/vue/hover-card'
import type { ChangeDetails } from '@ui-sdk/core'
import { AsChild } from '../shared/AsChild'
import PopupArrow from '../shared/popover/PopupArrow.vue'
import PopoverPanel from '../shared/popover/PopoverPanel.vue'
import { physicalSide } from '../../utils/document'
import { usePopupContainer } from '../../composables/usePopupContainer'
import { useDeferredTrigger } from '../shared/deferredTrigger'
import { useFocusOpening } from '../shared/focusOpening'
import type {
  HoverCardExposed,
  HoverCardProps,
  HoverCardSlotProps,
} from './types'

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(defineProps<HoverCardProps>(), {
  side: 'bottom',
  align: 'start',
  offset: 4,
  collisionPadding: 10,
  hoverDelay: 300,
  leaveDelay: 300,
  arrow: false,
})

const { container, mounted: hydrated } = usePopupContainer(() => props.portalTo)

const open = defineModel<boolean>('open', { default: false })
const state = computed(() => (open.value ? 'open' : 'closed'))

const controller = createHoverCardController()

// The trigger renders alone until it is first hovered or focused.
const { mounted, mount, shellProps } = useDeferredTrigger('hoverCard')

// ui-sdk returns focus to the trigger as the card closes, which must not open it
// again.
let closing = false
function onOpenChangeComplete(isOpen: boolean) {
  if (!isOpen) setTimeout(() => (closing = false))
}

const { listeners, clear } = useFocusOpening({
  open: () => {
    if (!open.value) controller.open({ reason: 'trigger-focus' })
  },
  delay: () => props.hoverDelay,
  skip: () => closing,
})

function setOpen(value: boolean) {
  open.value = value
}

function close() {
  setOpen(false)
}

// A press outside closes the card once its click is over, so a button that
// toggles the card can close it instead of opening it again.
function onOpenChange(value: boolean, details: ChangeDetails) {
  if (details.reason !== 'outside-press') return setOpen(value)
  details.cancel()
  const ended = new AbortController()
  const closeAfterClick = () => {
    ended.abort()
    setTimeout(() => open.value && close())
  }
  for (const type of ['pointerup', 'pointercancel']) {
    window.addEventListener(type, closeAfterClick, {
      capture: true,
      signal: ended.signal,
    })
  }
}

// Opening from the model, a template ref or a slot control mounts the card
// without a hover first.
watch(
  open,
  (isOpen) => {
    closing = !isOpen && mounted.value
    if (isOpen) mount()
    else clear()
  },
  { immediate: true },
)

const slotProps = computed<HoverCardSlotProps>(() => ({
  open: open.value,
  setOpen,
  close,
}))

defineExpose<HoverCardExposed>({
  open: () => setOpen(true),
  close,
})

defineSlots<{
  /** Trigger element. Rendered as-child so hover/focus a11y is auto-wired. */
  trigger?: (props: HoverCardSlotProps) => any
  /** Card contents, rendered inside the standard PopoverPanel shell. */
  default?: (props: HoverCardSlotProps) => any
}>()
</script>

<template>
  <AsChild v-if="!mounted" v-bind="shellProps">
    <slot name="trigger" v-bind="slotProps" />
  </AsChild>
  <HoverCardRoot
    v-else
    :open="hydrated && open"
    :controller="controller"
    :delay="hoverDelay"
    :close-delay="leaveDelay"
    @open-change="onOpenChange"
    @open-change-complete="onOpenChangeComplete"
  >
    <HoverCardTrigger>
      <template #render="{ props: part }">
        <AsChild v-bind="mergeProps(part, listeners)" :data-state="state">
          <slot name="trigger" v-bind="slotProps" />
        </AsChild>
      </template>
    </HoverCardTrigger>
    <HoverCardContent
      class="z-[100] overflow-visible"
      :data-state="state"
      :container="container"
      :side="physicalSide(side)"
      :align="align"
      :side-offset="offset"
      :collision-padding="collisionPadding"
    >
      <PopoverPanel>
        <slot v-bind="slotProps" />
      </PopoverPanel>
      <HoverCardArrow v-if="arrow" class="fill-surface-elevation-2">
        <template #render="{ props: part }">
          <PopupArrow v-bind="part" />
        </template>
      </HoverCardArrow>
    </HoverCardContent>
  </HoverCardRoot>
</template>
