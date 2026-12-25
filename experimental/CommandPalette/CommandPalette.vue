<template>
  <Dialog
    v-model:open="open"
    size="xl"
    position="top"
    bare
    @after-leave="reset"
  >
    <Command
      :controller="command"
      :query="query"
      :filter="false"
      :auto-highlight="false"
      :loop="false"
      :announcement="() => null"
      @value-change="onValueChange"
      @query-change="onQueryChange"
    >
      <template #render="{ props: root }">
        <div
          v-bind="mergeProps(root, $attrs)"
          data-slot="command-palette"
          class="flex max-h-[60vh] flex-col"
        >
          <!-- The dialog's accessible name. `bare` draws no header. -->
          <DialogTitle class="sr-only">{{ title }}</DialogTitle>
          <!--
            The parts sit in a column. `CommandPaletteList` is the listbox and
            the only thing that scrolls; the field, the empty state and the
            footer are its siblings. A listbox may own options and groups and
            nothing else, so they cannot live inside it, and being outside it
            they never need to be pinned over the rows.
          -->
          <slot v-bind="slotProps" />
        </div>
      </template>
    </Command>
  </Dialog>
</template>

<script setup lang="ts">
import { Command, createCommandController } from '@ui-sdk/vue/command'
import {
  computed,
  mergeProps,
  nextTick,
  shallowRef,
  triggerRef,
  watch,
} from 'vue'
import Dialog from '../../src/components/Dialog/Dialog.vue'
import { DialogTitle } from '../../src/components/Dialog/parts'
import {
  provideCommandPaletteContext,
  type CommandPaletteItemRegistration,
} from './context'
import { isEqual } from './isEqual'
import type {
  CommandPaletteEmits,
  CommandPaletteProps,
  CommandPaletteSelectEvent,
  CommandPaletteSlotProps,
  CommandPaletteValue,
} from './types'

defineOptions({ name: 'CommandPalette', inheritAttrs: false })

const props = withDefaults(defineProps<CommandPaletteProps>(), {
  filterable: true,
  title: 'Command palette',
})

const emit = defineEmits<CommandPaletteEmits>()

defineSlots<{
  /** The palette's parts. Receives the query, the active value and the empty state. */
  default: (props: CommandPaletteSlotProps) => any
}>()

/** Whether the palette is open. */
const open = defineModel<boolean>('open', { default: false })
/** The search text. Cleared when the palette closes. */
const query = defineModel<string>('query', { default: '' })

// `shallowRef`, so an object value comes back out of the slot props as the
// object the caller passed in and not a reactive proxy of it.
const activeValue = shallowRef<CommandPaletteValue | undefined>()
// ui-sdk tells rows apart by a string key, which each row makes for itself.
const activeKey = shallowRef<string | null>(null)
const command = createCommandController()

// `shallowRef` + `triggerRef`, so the registrations keep their `ComputedRef`
// shape instead of being unwrapped by a deep `ref`.
const items = shallowRef(new Map<string, CommandPaletteItemRegistration>())

function registerItem(
  key: string,
  registration: CommandPaletteItemRegistration,
) {
  items.value.set(key, registration)
  triggerRef(items)
  return () => {
    items.value.delete(key)
    triggerRef(items)
  }
}

function groupHasVisibleItems(groupId: symbol) {
  for (const item of items.value.values()) {
    if (item.groupId === groupId && item.visible.value) return true
  }
  return false
}

const empty = computed(() => {
  for (const item of items.value.values()) {
    if (item.visible.value) return false
  }
  return true
})

/**
 * Ordinary substring matching, the same rule `Combobox` and `MultiSelect`
 * apply to their options.
 */
function matches(text: string, keywords: string[]) {
  const currentQuery = query.value.trim().toLowerCase()
  if (!currentQuery) return true
  const haystack = [text, ...keywords].join(' ').toLowerCase()
  return haystack.includes(currentQuery)
}

function select(value: CommandPaletteValue, event: CommandPaletteSelectEvent) {
  emit('select', value, event)
  if (event.defaultPrevented) return
  open.value = false
}

function reset() {
  query.value = ''
  activeKey.value = null
  activeValue.value = undefined
}

function onValueChange(key: string | null, { reason }: { reason: string }) {
  activeKey.value = key
  // The row left. Keep its value, so the watcher below can find it again.
  if (reason === 'item-removed') return
  activeValue.value = valueOf(key)
}

function highlight(key: string | null) {
  // Nothing for ui-sdk to change, but the value of a row that left may remain.
  if (key === activeKey.value) activeValue.value = valueOf(key)
  else command.setValue(key)
}

function valueOf(key: string | null) {
  return key === null ? undefined : items.value.get(key)?.value()
}

// Text still being composed is not a query yet.
function onQueryChange(value: string, { composing }: { composing: boolean }) {
  if (!composing) query.value = value
}

/** The rows the keyboard can reach, in the order they are on screen. */
function reachableRows() {
  return Array.from(items.value)
    .filter(([, item]) => item.visible.value && !item.disabled())
    .sort(([, a], [, b]) => {
      const [first, second] = [a.element(), b.element()]
      if (!first || !second) return 0
      return first.compareDocumentPosition(second) &
        Node.DOCUMENT_POSITION_FOLLOWING
        ? -1
        : 1
    })
}

// Put the keyboard on the first item, so Enter always has a target.
watch(
  [open, query],
  async () => {
    if (!open.value) return
    await nextTick()
    highlight(reachableRows()[0]?.[0] ?? null)
  },
  { immediate: true },
)

// Rows can change while the query stays put. The highlight stays on its row,
// or on the row that now carries an equal value, or else goes to the first.
watch(
  () =>
    Array.from(
      items.value.values(),
      (item) => item.visible.value && !item.disabled(),
    ),
  async () => {
    if (!open.value) return
    await nextTick()
    const rows = reachableRows()
    if (rows.some(([key]) => key === activeKey.value)) return
    const same = rows.find(([, item]) =>
      isEqual(item.value(), activeValue.value),
    )
    highlight((same ?? rows[0])?.[0] ?? null)
  },
  { flush: 'post' },
)

const slotProps = computed<CommandPaletteSlotProps>(() => ({
  query: query.value,
  active: activeValue.value,
  empty: empty.value,
}))

provideCommandPaletteContext({
  query,
  title: computed(() => props.title),
  filterable: computed(() => props.filterable),
  activeKey,
  activeValue,
  empty,
  matches,
  registerItem,
  groupHasVisibleItems,
  select,
})
</script>
