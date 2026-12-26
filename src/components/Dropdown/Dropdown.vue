<template>
  <MenuRoot
    :open="mounted && openModel"
    modal
    @open-change="openModel = $event"
  >
    <MenuTrigger :disabled="triggerDisabled">
      <template #render="{ props: part }">
        <AsChild
          ref="triggerRef"
          v-bind="part"
          :data-state="state"
          @click.capture="rememberOpen"
          @click="openAfterCanceledPress"
        >
          <slot
            v-if="$slots.trigger"
            name="trigger"
            v-bind="{ ...attrs, ...triggerSlotProps }"
          />
          <slot
            v-else-if="$slots.default"
            v-bind="{ ...attrs, ...triggerSlotProps }"
          />
          <!--
            No active/open prop: the trigger gets `data-state="open"` and Button
            holds the pressed look off that.
          -->
          <Button v-else v-bind="{ ...button, ...attrs }">
            {{ button?.label || 'Options' }}
          </Button>
        </AsChild>
      </template>
    </MenuTrigger>

    <MenuContent
      data-motion="instant"
      :data-state="state"
      :class="menuClasses.content"
      :container="container"
      :side="physicalSide(side)"
      :align="align"
      :side-offset="offset"
      :style="{
        width: matchTriggerWidth ? 'var(--anchor-width)' : undefined,
        '--menu-max-width': maxWidth,
      }"
    >
      <Menu
        :groups="groups"
        :max-width="maxWidth"
        :portal-to="portalTo"
        :close="close"
        :slot-fns="slots"
      />
    </MenuContent>
  </MenuRoot>
</template>

<script setup lang="ts">
import { computed, ref, useAttrs } from 'vue'
import { Menu as MenuRoot, MenuContent, MenuTrigger } from '@ui-sdk/vue/menu'
import { AsChild, refElement } from '../shared/AsChild'
import { physicalSide } from '../../utils/document'
import { Button } from '../Button'
import Menu from '../Menu/Menu.vue'
import type { DropdownProps, DropdownSlots } from './types'
import {
  menuClasses,
  normalizeMenuOptions,
  readMenuMaxWidth,
  warnRemoved,
} from '../Menu/utils'
import { usePopupContainer } from '../../composables/usePopupContainer'
import { useReactiveSlots } from '../../composables/useReactiveSlots'

defineOptions({
  inheritAttrs: false,
})

const openModel = defineModel<boolean>('open', { default: false })
const attrs = useAttrs()
const slots = useReactiveSlots<DropdownSlots>()

const props = withDefaults(defineProps<DropdownProps>(), {
  options: () => [],
  side: 'bottom',
  align: 'start',
  offset: 4,
})

const { container, mounted } = usePopupContainer(() => props.portalTo)

const state = computed(() => (openModel.value ? 'open' : 'closed'))

const triggerRef = ref<unknown>(null)
// Read on each open, so the value follows the trigger's current styles.
const maxWidth = computed(() =>
  openModel.value ? readMenuMaxWidth(refElement(triggerRef.value)) : undefined,
)

function close() {
  openModel.value = false
}

function setOpen(value: boolean) {
  if (triggerDisabled.value && value) return
  openModel.value = value
}

// ui-sdk opens on the press and ignores the click that ends it. After a press
// that never clicks (canceled, or released outside the window), it ignores the
// next Enter or screen reader press instead: a click with a `detail` of 0.
let wasOpen = false
function rememberOpen() {
  wasOpen = openModel.value
}
function openAfterCanceledPress(event: MouseEvent) {
  if (event.detail === 0 && !wasOpen && !openModel.value) setOpen(true)
}

const groups = computed(() => {
  return normalizeMenuOptions(props.options)
})

const triggerDisabled = computed(() => {
  return (
    props.button?.disabled === true ||
    (attrs.disabled !== undefined && attrs.disabled !== false)
  )
})

if (import.meta.env.DEV && 'placement' in attrs) {
  warnRemoved(
    '[Dropdown] `placement` is removed and ignored; use `align` (`placement="right"` → `align="end"`, `placement="center"` → `align="center"`).',
  )
}

const triggerSlotProps = computed(() => ({
  open: openModel.value,
  setOpen,
  close,
  disabled: triggerDisabled.value,
}))

defineSlots<DropdownSlots>()
</script>
