<script setup lang="ts">
import { nextTick, ref } from 'vue'
import TooltipRoot from './TooltipRoot.vue'
import { AsChild } from '../shared/AsChild'
import { useDeferredTrigger } from '../shared/deferredTrigger'
import type { TooltipProps } from './types'

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(defineProps<TooltipProps>(), {
  text: '',
  side: 'top',
  offset: 4,
  hoverDelay: 500,
  bare: false,
  disabled: false,
})

const root = ref<InstanceType<typeof TooltipRoot>>()

// The trigger renders alone until it is first hovered or focused.
const { mounted, shellProps, stopHandoff } = useDeferredTrigger(
  'tooltip',
  () => void nextTick(() => root.value?.open()),
)

defineSlots<{
  /**
   * The trigger. Tooltip is the one overlay whose `#default` is the trigger
   * rather than the content — the shorthand `<Tooltip text="…"><Button /></Tooltip>`
   * is the overwhelmingly common shape, and `#content` names the other half.
   */
  default?: () => any

  /** The tooltip's content. Takes precedence over `text`. */
  content?: () => any
}>()
</script>

<template>
  <slot v-if="disabled" />
  <AsChild v-else-if="!mounted" v-bind="shellProps">
    <slot />
  </AsChild>
  <TooltipRoot
    v-else
    ref="root"
    :hover-delay="hoverDelay"
    :side="side"
    :offset="offset"
    :text="text"
    :bare="bare"
    @before-unmount="stopHandoff"
  >
    <slot />
    <template v-if="$slots.content" #content>
      <slot name="content" />
    </template>
  </TooltipRoot>
</template>
