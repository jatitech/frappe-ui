<template>
  <MenuRoot
    :open="mounted && openModel"
    :controller="controller"
    modal
    @open-change="openModel = $event"
  >
    <MenuContextTrigger>
      <template #render="{ props: part }">
        <AsChild ref="triggerRef" v-bind="part" :data-state="state">
          <slot
            v-if="$slots.trigger"
            name="trigger"
            v-bind="triggerSlotProps"
          />
          <slot v-else v-bind="triggerSlotProps" />
        </AsChild>
      </template>
    </MenuContextTrigger>

    <MenuContent
      data-motion="instant"
      :data-state="state"
      :class="menuClasses.content"
      :container="container"
      :style="{ '--menu-max-width': maxWidth }"
    >
      <Menu
        :groups="groups"
        :max-width="maxWidth"
        :close="close"
        :slot-fns="slots"
        :portal-to="portalTo"
      />
    </MenuContent>
  </MenuRoot>
</template>

<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import {
  Menu as MenuRoot,
  MenuContent,
  MenuContextTrigger,
  createMenuController,
} from '@ui-sdk/vue/menu'
import { AsChild, refElement } from '../shared/AsChild'
import Menu from '../Menu/Menu.vue'
import {
  menuClasses,
  normalizeMenuOptions,
  readMenuMaxWidth,
} from '../Menu/utils'
import type {
  ContextMenuProps,
  ContextMenuSlots,
  ContextMenuTriggerSlotProps,
} from './types'
import { usePopupContainer } from '../../composables/usePopupContainer'
import { useReactiveSlots } from '../../composables/useReactiveSlots'

defineOptions({ inheritAttrs: false })

const openModel = defineModel<boolean>('open', { default: false })

const props = withDefaults(defineProps<ContextMenuProps>(), {
  options: () => [],
})

defineSlots<ContextMenuSlots>()

const slots = useReactiveSlots<ContextMenuSlots>()

const { container, mounted } = usePopupContainer(() => props.portalTo)

const groups = computed(() => normalizeMenuOptions(props.options))
const controller = createMenuController()
const state = computed(() => (openModel.value ? 'open' : 'closed'))
const triggerRef = ref<unknown>(null)
// Read on each open, so the value follows the trigger's current styles.
const maxWidth = computed(() =>
  openModel.value ? readMenuMaxWidth(refElement(triggerRef.value)) : undefined,
)

function close() {
  setOpen(false)
}

function setOpen(value: boolean) {
  if (!value || openModel.value) {
    openModel.value = value
    return
  }
  // A menu opened without a right-click has no point to open at. Use the
  // trigger's lower-left corner.
  const bounds = refElement(triggerRef.value)?.getBoundingClientRect()
  void controller.open({
    anchor: bounds && { x: bounds.left, y: bounds.bottom },
  })
}

const triggerSlotProps = computed<ContextMenuTriggerSlotProps>(() => ({
  open: openModel.value,
  setOpen,
  close,
}))

// Standard context menu behaviour: lock scroll while open so an accidental
// trackpad flick doesn't destroy the interaction. `scroll` events aren't
// cancelable, so we intercept `wheel` + `touchmove` instead.
function preventScroll(e: Event) {
  if (e.target instanceof Element && e.target.closest('[role="menu"]')) return
  e.preventDefault()
}

let removeScrollLock: (() => void) | null = null

watch(
  openModel,
  (isOpen) => {
    removeScrollLock?.()
    removeScrollLock = null

    if (isOpen) {
      // Lock scroll
      window.addEventListener('wheel', preventScroll, {
        passive: false,
        capture: true,
      })
      window.addEventListener('touchmove', preventScroll, {
        passive: false,
        capture: true,
      })
      // Re-enable scroll when the menu closes
      removeScrollLock = () => {
        window.removeEventListener('wheel', preventScroll, { capture: true })
        window.removeEventListener('touchmove', preventScroll, {
          capture: true,
        })
      }
    }
  },
  { immediate: true },
)

onUnmounted(() => {
  removeScrollLock?.()
})
</script>
