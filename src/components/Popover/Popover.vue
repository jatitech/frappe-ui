<template>
  <PopoverRoot
    :open="mounted && isOpen"
    :dismissible="dismissible"
    :modal="autoFocus ? 'trap-focus' : false"
    @open-change="onOpenChange"
  >
    <!--
      In `click` mode ui-sdk's PopoverTrigger adds click, keyboard and aria
      wiring to the trigger. In `manual` mode the trigger gets nothing.
    -->
    <AsChild
      v-if="trigger === 'manual'"
      ref="triggerRef"
      data-slot="popover-trigger"
    >
      <slot name="trigger" v-bind="slotProps" />
    </AsChild>
    <PopoverTrigger v-else ref="triggerRef">
      <template #render="{ props: part }">
        <AsChild v-bind="part" :data-state="state">
          <slot name="trigger" v-bind="slotProps" />
        </AsChild>
      </template>
    </PopoverTrigger>

    <PopoverContent
      class="z-[100] overflow-visible"
      :data-state="state"
      :container="container"
      :anchor="anchor"
      :side="physicalSide(side)"
      :align="align"
      :side-offset="offset"
      :collision-padding="collisionPadding"
      :initial-focus="autoFocus ? 'auto' : 'none'"
      :style="{
        minWidth: matchTriggerWidth ? 'var(--anchor-width)' : undefined,
      }"
    >
      <template #render="{ props: part }">
        <div ref="contentRef" v-bind="part">
          <slot v-if="bare" v-bind="slotProps" />
          <PopoverPanel v-else>
            <slot v-bind="slotProps" />
          </PopoverPanel>
          <PopoverArrow v-if="arrow" class="fill-surface-elevation-2">
            <template #render="{ props: part }">
              <PopupArrow v-bind="part" />
            </template>
          </PopoverArrow>
        </div>
      </template>
    </PopoverContent>
  </PopoverRoot>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { ChangeDetails } from '@ui-sdk/core'
import {
  Popover as PopoverRoot,
  PopoverArrow,
  PopoverContent,
  PopoverTrigger,
} from '@ui-sdk/vue/popover'
import { AsChild, refElement } from '../shared/AsChild'
import PopupArrow from '../shared/popover/PopupArrow.vue'
import PopoverPanel from '../shared/popover/PopoverPanel.vue'
import { physicalSide } from '../../utils/document'
import { usePopupContainer } from '../../composables/usePopupContainer'
import type { PopoverEmits, PopoverProps, PopoverSlotProps } from './types'

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(defineProps<PopoverProps>(), {
  open: undefined,
  side: 'bottom',
  align: 'start',
  offset: 4,
  collisionPadding: 10,
  dismissible: true,
  autoFocus: true,
  trigger: 'click',
  matchTriggerWidth: false,
  bare: false,
  arrow: false,
})

const { container, mounted } = usePopupContainer(() => props.portalTo)

const emit = defineEmits<PopoverEmits>()

// Controlled when the parent binds `open`, uncontrolled otherwise.
const controlled = computed(() => props.open !== undefined)
const uncontrolledOpen = ref(false)
const triggerRef = ref<unknown>(null)
const contentRef = ref<HTMLElement | null>(null)

const isOpen = computed<boolean>({
  get: () => (controlled.value ? Boolean(props.open) : uncontrolledOpen.value),
  set: (value: boolean) => {
    if (!controlled.value) {
      uncontrolledOpen.value = value
    }
    emit('update:open', value)
  },
})

// `open` and `close` report the state the popover actually reached, not the one
// ui-sdk asked for. A controlled parent may decline the request — binding `:open`
// and honouring `update:open` only on the way down is how a consumer delays or
// suppresses opening — and a popover that never opened must not announce that it
// did, or whatever `@open` set up is never taken down by the `@close` that never
// comes. `update:open` above stays on the request: that IS the request.
//
// The default `pre` flush runs before the content renders and keeps the pair in
// its old order, after `update:open`.
watch(isOpen, (value) => (value ? emit('open') : emit('close')))

// ui-sdk only knows a trigger it wired, so a `manual` one is named as the anchor.
const anchor = computed<HTMLElement | undefined>(
  () =>
    (props.reference as HTMLElement | undefined) ??
    (props.trigger === 'manual' && isOpen.value
      ? (refElement(triggerRef.value) ?? undefined)
      : undefined),
)

function open() {
  if (isOpen.value) return
  isOpen.value = true
}

function close() {
  if (!isOpen.value) return
  isOpen.value = false
}

function setOpen(value: boolean) {
  if (value) open()
  else close()
}

defineExpose({
  /** Opens the popover. Does nothing when it is already open. */
  open,
  /** Closes the popover. Does nothing when it is already closed. */
  close,
  /** The content element. `null` while the popover is closed. */
  get contentEl() {
    return contentRef.value
  },
})

// `open` is the state, not a method. It matches the other trigger slots.
const slotProps = computed<PopoverSlotProps>(() => ({
  open: isOpen.value,
  setOpen,
  close,
}))

const state = computed(() => (isOpen.value ? 'open' : 'closed'))

function onOpenChange(value: boolean, details: ChangeDetails) {
  // To ui-sdk a press on a `manual` trigger is a press outside. Only the caller
  // opens and closes from that trigger.
  const target = details.event?.target
  if (
    details.reason === 'outside-press' &&
    target instanceof Node &&
    refElement(triggerRef.value)?.contains(target)
  ) {
    details.cancel()
    return
  }
  isOpen.value = value
}

defineSlots<{
  /** Trigger element. Rendered as the popover's trigger, with no wrapper. */
  trigger?: (props: PopoverSlotProps) => any
  /** Popover content, rendered inside the shared panel shell unless `bare`. */
  default?: (props: PopoverSlotProps) => any
}>()
</script>
