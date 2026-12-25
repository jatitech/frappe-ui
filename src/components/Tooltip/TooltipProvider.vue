<script setup lang="ts">
import { provide } from 'vue'
import { warnOnce } from '../../utils/warnDeprecated'
import { tooltipGroupKey } from './provider'

/**
 * Sets one hover delay for every `<Tooltip>` and tooltip-bearing `<Button>`
 * inside it. Once a tooltip has opened, the pointer opens the next one with no
 * delay for a short time, with or without this provider.
 *
 * ```vue
 * <TooltipProvider>
 *   <Button icon="bold" :tooltip="'Bold'" />
 *   <Tooltip text="Italic"><button>…</button></Tooltip>
 *   <Tooltip text="Underline"><button>…</button></Tooltip>
 * </TooltipProvider>
 * ```
 */
const props = withDefaults(
  defineProps<{
    /** Delay in milliseconds before the first tooltip in the group opens. */
    hoverDelay?: number
    /**
     * Has no effect. After a tooltip closes, the next one opens with no delay
     * for 400 milliseconds, on the whole page.
     *
     * @deprecated
     */
    skipDelay?: number
    /**
     * When `true`, hovering the tooltip body closes it as the pointer
     * leaves the trigger.
     */
    disableHoverableContent?: boolean
  }>(),
  { hoverDelay: 500, disableHoverableContent: false },
)

provide(tooltipGroupKey, props)

if (props.skipDelay !== undefined) {
  warnOnce(
    'deprecated:TooltipProvider.skipDelay',
    '[frappe-ui] TooltipProvider `skipDelay` is deprecated and has no effect. The next tooltip opens with no delay for 400 ms after one closes.',
  )
}
</script>

<template>
  <slot />
</template>
