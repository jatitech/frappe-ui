<template>
  <!-- No wrapper element: a listbox owns options and groups, nothing else. -->
  <CommandItem
    v-if="visible"
    :value="key"
    :label="filterText || undefined"
    :disabled="disabled"
    :on-select="() => element()?.click()"
  >
    <template #render="{ props: { onClick: _, ...row } }">
      <component
        :is="as"
        ref="item"
        v-bind="mergeProps(row, { onClick }, $attrs, checkedHref($attrs))"
        :id="row.id"
        data-slot="command-palette-item"
        :data-state="active ? 'active' : undefined"
        aria-selected="false"
        class="mx-2.5 flex min-w-0 cursor-default items-center rounded-4 px-2 py-2 text-base leading-tighter text-ink-gray-8 outline-none data-[state=active]:bg-surface-gray-2 data-[disabled]:cursor-not-allowed data-[disabled]:text-ink-gray-4"
      >
        <slot name="prefix" v-bind="slotProps" />
        <span
          ref="labelEl"
          data-slot="command-palette-item-label"
          class="overflow-hidden text-ellipsis whitespace-nowrap"
        >
          <slot v-bind="slotProps" />
        </span>
        <span v-if="$slots.suffix" class="ms-auto whitespace-nowrap ps-2">
          <slot name="suffix" v-bind="slotProps" />
        </span>
      </component>
    </template>
  </CommandItem>
</template>

<script setup lang="ts">
import { CommandItem } from '@ui-sdk/vue/command'
import {
  computed,
  mergeProps,
  nextTick,
  onMounted,
  onUnmounted,
  onUpdated,
  ref,
  useTemplateRef,
  watch,
} from 'vue'
import {
  useCommandPaletteContext,
  useCommandPaletteGroupContext,
  useCommandPaletteListContext,
} from './context'
import { safeHref } from '#utils/url-safety'
import { useId } from '#utils/useId'
import type {
  CommandPaletteItemEmits,
  CommandPaletteItemProps,
  CommandPaletteItemSlotProps,
  CommandPaletteSelectEvent,
} from './types'

defineOptions({ name: 'CommandPaletteItem', inheritAttrs: false })

const props = withDefaults(defineProps<CommandPaletteItemProps>(), {
  as: 'div',
})

const emit = defineEmits<CommandPaletteItemEmits>()

defineSlots<{
  /** The item's label. The client filter matches its text. */
  default: (props: CommandPaletteItemSlotProps) => any
  /** Leading content, before the label. */
  prefix?: (props: CommandPaletteItemSlotProps) => any
  /** Trailing content, pushed to the end of the row. */
  suffix?: (props: CommandPaletteItemSlotProps) => any
}>()

const palette = useCommandPaletteContext()

const group = useCommandPaletteGroupContext()
const list = useCommandPaletteListContext()

if (import.meta.env.DEV && !palette) {
  console.warn(
    '[frappe-ui] CommandPaletteItem has to render inside a CommandPalette.',
  )
} else if (import.meta.env.DEV && !list) {
  // `CommandPaletteList` is the listbox. Outside it a row belongs to none, and
  // a screen reader cannot place it.
  console.warn(
    '[frappe-ui] CommandPaletteItem has to render inside a CommandPaletteList.',
  )
}

// ui-sdk tells rows apart by a string, and a palette value can be any object.
const key = useId()

// A plain element, or the root of the component `as` renders.
const item = useTemplateRef<HTMLElement | { $el: HTMLElement }>('item')

function element() {
  const current = item.value
  return current && '$el' in current ? current.$el : current
}

// The label's own text, so the filter reads the label and not the shortcut
// hint or the badge a caller draws in `#suffix`. `label` overrides it.
const labelEl = useTemplateRef<HTMLElement>('labelEl')
const renderedText = ref('')

function readRenderedText() {
  const text = labelEl.value?.textContent?.trim()
  if (text) renderedText.value = text
}

onMounted(() => {
  readRenderedText()
  if (import.meta.env.DEV) nextTick(warnIfNothingToMatch)
})

onUpdated(() => {
  readRenderedText()
  if (import.meta.env.DEV) warnIfNothingToMatch()
})

// An item with no text of its own and no `label` has nothing to match, so the
// filter can never narrow it away and it sits under every query.
//
// The check waits for a query. Text is read off the mounted element, and an
// item whose slot fills a render later has none to read at first, so mount
// time cannot tell an unfilterable row from one that is about to be fine. By
// the time there is a query to answer, the text has arrived or it never will.
let warned = false

function warnIfNothingToMatch() {
  if (warned) return
  if (!palette?.filterable.value) return
  if (!palette.query.value || filterText.value) return
  warned = true
  console.warn(
    '[frappe-ui] CommandPaletteItem draws no text, so the filter keeps it under every query. Give it a `label`.',
  )
}

const filterText = computed(() => props.label ?? renderedText.value)

const visible = computed(() => {
  if (!palette) return true
  if (!palette.filterable.value) return true
  // Nothing to filter on yet. The label is measured off the mounted element,
  // so an item that opens with a query already typed has to render once
  // before it can know its own text. Hiding it first would keep it hidden.
  if (!filterText.value) return true
  return palette.matches(filterText.value, props.keywords ?? [])
})

if (import.meta.env.DEV) {
  watch(
    () => palette?.query.value,
    () => nextTick(warnIfNothingToMatch),
  )
}

const unregister = palette?.registerItem(key, {
  groupId: group?.id ?? null,
  visible,
  value: () => props.value,
  disabled: () => !!props.disabled,
  element,
})

onUnmounted(() => unregister?.())

// The one row state a palette has. There is no lasting selection to draw: a
// pick closes the palette, unless a handler keeps it open.
const active = computed(() => palette?.activeKey.value === key)

const slotProps = computed<CommandPaletteItemSlotProps>(() => ({
  active: active.value,
  disabled: props.disabled ?? false,
}))

// Check only an href the caller passed. Adding `href: undefined` would fall
// through a RouterLink onto its anchor and erase the href it generates.
function checkedHref(attrs: Record<string, unknown>) {
  return 'href' in attrs ? { href: safeHref(attrs.href) } : {}
}

// Enter clicks the row too, so every pick carries a click for the caller.
function onClick(originalEvent: PointerEvent) {
  if (props.disabled) {
    originalEvent.preventDefault()
    return
  }
  const event: CommandPaletteSelectEvent = new CustomEvent(
    'command-palette.select',
    { cancelable: true, detail: { originalEvent, value: props.value } },
  )
  emit('select', event)
  if (event.defaultPrevented) return
  palette?.select(props.value, event)
}
</script>
