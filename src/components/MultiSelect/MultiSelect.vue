<script setup lang="ts">
import {
  computed,
  mergeProps,
  ref,
  useAttrs,
  useTemplateRef,
  watch,
} from 'vue'
import type { ChangeDetails } from '@ui-sdk/core'
import {
  Combobox as ComboboxRoot,
  ComboboxContent,
  ComboboxInput,
  ComboboxTrigger,
} from '@ui-sdk/vue/combobox'
import { physicalSide } from '../../utils/document'
import Button from '../Button/Button.vue'
import { Spinner } from '../Spinner'
import MultiSelectResults from './MultiSelectResults.vue'
import { useInputLabeling } from '../../composables/useInputLabeling'
import { useReactiveSlots } from '../../composables/useReactiveSlots'
import { usePopupContainer } from '../../composables/usePopupContainer'
import { announceEmpty } from '../shared/selection/announceEmpty'
import { useTriggerFocusReturn } from '../shared/selection/useTriggerFocusReturn'
import { valueKey } from '../shared/selection/utils'
import { AsChild, refElement } from '../shared/AsChild'
import PopoverPanel from '../shared/popover/PopoverPanel.vue'
import { useFilteredGroups } from '../shared/selection/useFilteredGroups'
import { rankMatch } from '../../utils/rankMatch'
import { useIsModelBound } from '../shared/selection/useIsModelBound'
import OptionIcon from '../shared/selection/OptionIcon.vue'
import {
  InputDescription,
  InputError,
  InputLabel,
  LabelingWrapper,
} from '../InputLabeling'
import type { SelectionExposed } from '../shared/selection/types'
import type {
  MultiSelectEmits,
  MultiSelectOption,
  MultiSelectProps,
  MultiSelectSearchSlotProps,
  MultiSelectSlotProps,
  MultiSelectSlots,
} from './types'
import {
  inputFontSizeClasses,
  isGroupedOption,
  matchesOption,
  normalizeMultiSelectOptions,
  triggerBaseClasses,
  triggerSizeClasses,
  triggerVariantClasses,
} from './utils'
import type { NormalizedOption } from './utils'
import { withInvalidBorder } from '../../utils/invalidBorder'

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(defineProps<MultiSelectProps>(), {
  options: () => [],
  variant: 'subtle',
  size: 'sm',
  placeholder: 'Select option',
  disabled: false,
  hideSearch: false,
  loading: false,
  filterable: true,
  emptyText: 'No results',
  side: 'bottom',
  align: 'start',
  offset: 4,
})

const { container, mounted } = usePopupContainer(() => props.portalTo)

const emit = defineEmits<MultiSelectEmits>()
const attrs = useAttrs()
const slots = useReactiveSlots<MultiSelectSlots>()

// `MultiSelectResults` dispatches on dynamic names (`item-${slot}`), which the
// enumerated `MultiSelectSlots` cannot express. Same object, so reads still go
// through the proxy.
const slotFns = slots as Record<string, ((props?: any) => any) | undefined>

const model = defineModel<Array<string | number>>({ default: () => [] })
// Documented on `open` in `./types.ts`. A JSDoc block here would be appended
// to that description by `propsgen`, not replace it.
const open = defineModel<boolean>('open', { default: false })
// Optional outside-in control of the search box. Unbound, `defineModel` keeps
// the value local, so `v-model:query` is never required. Documented on `query`
// in `./types.ts`.
const query = defineModel<string>('query', { default: '' })
// Bound, the query is the consumer's — the component never resets it (see the
// open watcher at the bottom of this block).
const isQueryBound = useIsModelBound('query')

const hasTypedSinceOpen = ref(false)

const searchInputRef = useTemplateRef('searchInput')
const triggerRef = useTemplateRef('trigger')
const contentRef = useTemplateRef('content')

const {
  inputId,
  labelId,
  descriptionId,
  errorMessageId,
  describedBy,
  hasError,
  errorLines,
  showDescription,
} = useInputLabeling(props, {
  size: () => props.size,
  variant: () => props.variant,
  disabled: () => props.disabled,
  hasLabelSlot: () => Boolean(slots.label),
  hasDescriptionSlot: () => Boolean(slots.description),
})

const triggerAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs
  return rest
})

// The list is named like the field: by its label, else by the name given to
// the component itself.
const listAttrs = computed(() =>
  props.label || slots.label
    ? { 'aria-labelledby': labelId.value }
    : {
        'aria-label': attrs['aria-label'],
        'aria-labelledby': attrs['aria-labelledby'],
      },
)

const hasLabeling = computed(() => {
  return Boolean(
    props.label ||
    props.description ||
    hasError.value ||
    slots.label ||
    slots.description,
  )
})

const normalizedGroups = computed(() =>
  normalizeMultiSelectOptions(props.options),
)

const allOptions = computed<NormalizedOption[]>(() =>
  normalizedGroups.value.flatMap((group) => group.options),
)

// The consumer's own option objects, untouched by normalization. Handed back
// through `update:selectedOptions` so custom fields survive identity-intact —
// the family rule is that anything returning an option returns the original.
const rawOptions = computed<MultiSelectOption[]>(() =>
  (props.options ?? []).flatMap((entry) => {
    if (!entry) return []
    return isGroupedOption(entry) ? entry.options : [entry]
  }),
)

const safeModel = computed<Array<string | number>>(() =>
  Array.isArray(model.value) ? model.value : [],
)

/** A model value that no option has still counts, so toggling a row keeps it. */
const selectedItems = computed<NormalizedOption[]>(() =>
  safeModel.value.map(
    (value) =>
      allOptions.value.find((option) => option.value === value) ?? {
        value,
        label: String(value),
        resolvedSlots: {},
      },
  ),
)

const selectedOptions = computed(() =>
  safeModel.value
    .map(
      (value) =>
        allOptions.value.find((option) => option.value === value) ?? null,
    )
    .filter((option): option is NormalizedOption => Boolean(option)),
)

// The compact label shown in the default button trigger. For exactly
// one selected option we show its label (and its prefix/icon is rendered
// in the trigger's prefix area — see template). For 2+ we collapse to
// "N selected" so the width doesn't balloon.
const triggerSummary = computed(() => {
  if (selectedOptions.value.length === 0) return props.placeholder
  if (selectedOptions.value.length === 1) return selectedOptions.value[0].label
  return `${selectedOptions.value.length} selected`
})

// The single selected option — used by the template to reuse
// `#item-prefix` / auto-render the icon in the trigger prefix area.
const singleSelectedOption = computed(() =>
  selectedOptions.value.length === 1 ? selectedOptions.value[0] : null,
)

// Phantom-sizer text: pins width to the larger of `placeholder` and the
// worst-case "N selected" string, so the trigger doesn't resize as the
// count climbs from one digit to two. Single-label display for 1-selected
// can exceed this width and will truncate — width stays capped by the
// sizer's minimum, not the label's length.
const triggerSizingText = computed(() => {
  const maxCount = Math.max(allOptions.value.length, 1)
  return [props.placeholder, `${maxCount} selected`].join('\n')
})

const typedQuery = computed(() => (hasTypedSinceOpen.value ? query.value : ''))

const filteredGroups = useFilteredGroups({
  groups: normalizedGroups,
  open,
  hasTypedSinceOpen,
  query,
  matches: matchesOption,
  rank: (item, q) => rankMatch(item.label, q),
  filterable: () => props.filterable ?? true,
})

const hasVisibleItems = computed(() =>
  filteredGroups.value.some((group) => group.options.length > 0),
)

const showEmpty = computed(() => !props.loading && !hasVisibleItems.value)

const allSelected = computed(() => {
  const selectable = allOptions.value.filter((option) => !option.disabled)
  if (selectable.length === 0) return false
  const selected = new Set(safeModel.value)
  return selectable.every((option) => selected.has(option.value))
})

// Single write path for the selection so `update:selectedOptions` cannot
// drift from `update:modelValue`.
function setModel(values: Array<string | number>) {
  model.value = values
  emit(
    'update:selectedOptions',
    values
      .map(
        (value) =>
          rawOptions.value.find((option) => option.value === value) ?? null,
      )
      .filter((option): option is MultiSelectOption => Boolean(option)),
  )
}

function clear() {
  setModel([])
}

function selectAll() {
  setModel(
    allOptions.value
      .filter((option) => !option.disabled)
      .map((option) => option.value),
  )
}

// A label click is forwarded to the trigger. When the list was open, the
// label's pointerdown already closed it as an outside press, and the forwarded
// click would open it again, so the label click is cancelled then (#715).
let openOnLabelPress = false

function handleLabelPointerdown() {
  openOnLabelPress = open.value
}

function handleLabelClick(event: MouseEvent) {
  if (openOnLabelPress) event.preventDefault()
}

function setOpen(value: boolean) {
  if (props.disabled && value) return
  open.value = value
}

function close() {
  setOpen(false)
}

function setQuery(value: string) {
  if (props.disabled) return
  query.value = value
}

function focusSearch(options?: FocusOptions) {
  refElement(searchInputRef.value)?.focus(options)
}

/** Focuses the trigger. */
function focus(options?: FocusOptions) {
  refElement(triggerRef.value)?.focus(options)
}

useTriggerFocusReturn(open, contentRef, () => refElement(triggerRef.value))

const slotProps = computed<MultiSelectSlotProps>(() => ({
  open: open.value,
  disabled: Boolean(props.disabled),
  query: typedQuery.value,
  selectedOptions: selectedOptions.value,
  clear,
  setOpen,
  close,
}))

const searchSlotProps = computed<MultiSelectSearchSlotProps>(() => ({
  query: typedQuery.value,
  setQuery,
  disabled: Boolean(props.disabled),
  focus: focusSearch,
}))

function handleValueChange(
  items: NormalizedOption[] | null,
  details: ChangeDetails,
) {
  // Backspace in the empty search box would drop the last value, which only
  // makes sense where the values sit in the box as chips.
  if (details.reason === 'remove-press') return details.cancel()
  setModel((items ?? []).map((item) => item.value))
}

function handleQueryChange(value: string, details: ChangeDetails) {
  if (details.reason === 'input-change') setQuery(value)
  else details.cancel()
}

const highlightedValue = ref<string | number | null>(null)

const highlightedOption = computed<MultiSelectOption | null>(
  () =>
    rawOptions.value.find(
      (option) => option.value === highlightedValue.value,
    ) ?? null,
)

watch(highlightedOption, (option) => emit('highlight', option))

watch(open, (isOpen) => {
  if (!isOpen) highlightedValue.value = null
})

const itemKey = (item: NormalizedOption) => valueKey(item.value)
const itemLabel = (item: NormalizedOption) => item.label
const announcement = computed(() => announceEmpty(props.emptyText))
const state = computed(() => (open.value ? 'open' : 'closed'))

const triggerClasses = computed(() => [
  triggerBaseClasses,
  triggerSizeClasses(props.size),
  inputFontSizeClasses(props.size),
  withInvalidBorder(
    triggerVariantClasses(props.variant, Boolean(props.disabled)),
    hasError.value && !props.disabled,
  ),
])

// Query filtering is gated on the user having typed since the popover opened.
// Deriving that from the query itself (rather than setting it at each write
// site) keeps it correct for every path into the query: typing, the slot's
// `setQuery`, a bound `v-model:query`, and the reset below. In particular,
// clearing must restore "hasn't typed", not assert the opposite.
watch(
  query,
  (value) => {
    hasTypedSinceOpen.value = value !== ''
  },
  { immediate: true },
)

watch(open, (isOpen, wasOpen) => {
  if (isOpen === wasOpen) return

  // A bound `query` belongs to the consumer: resetting it here would emit
  // `update:query('')` and wipe whatever they seeded. Leave it alone and treat
  // a surviving query as an active filter, otherwise the search box would read
  // "ba" over an unfiltered list.
  if (isQueryBound()) {
    hasTypedSinceOpen.value = query.value !== ''
    return
  }

  if (query.value !== '') query.value = ''
  hasTypedSinceOpen.value = false
})

defineExpose<SelectionExposed>({
  clear,
  /** Moves focus to the trigger. */
  focus,
})
defineSlots<MultiSelectSlots>()
</script>

<template>
  <LabelingWrapper
    :enabled="hasLabeling"
    :wrapper-class="['space-y-1.5', attrs.class as any]"
    :wrapper-style="attrs.style as any"
  >
    <InputLabel
      v-if="label || $slots.label"
      :id="labelId"
      :for-id="inputId"
      :label="label"
      :required="required"
      @pointerdown="handleLabelPointerdown"
      @click="handleLabelClick"
    >
      <template v-if="$slots.label" #default="slotProps">
        <slot name="label" v-bind="slotProps" />
      </template>
    </InputLabel>
    <ComboboxRoot
      multiple
      keep-query
      :value="selectedItems"
      :query="query"
      :open="mounted && open"
      :disabled="disabled"
      :filter="false"
      auto-highlight="always"
      :item-to-value="itemKey"
      :item-to-label="itemLabel"
      :status="loading ? 'loading' : undefined"
      :announcement="announcement"
      @value-change="handleValueChange"
      @query-change="handleQueryChange"
      @open-change="setOpen"
      @highlight="highlightedValue = $event?.value ?? null"
    >
      <ComboboxTrigger ref="trigger">
        <template #render="{ props: part }">
          <AsChild v-if="$slots.trigger" v-bind="part" :data-state="state">
            <slot name="trigger" v-bind="slotProps" />
          </AsChild>

          <!--
        Rendered as a raw `<button>` so prefix / label / chevron are
        direct flex children and `justify-between` + label `flex-1` align
        cleanly. Wrapping in `<Button>` would nest the label inside
        Button's own default-slot `<span>`, which is content-sized and
        would center the label when a width class is applied.
      -->
          <button
            v-else
            v-bind="mergeProps(triggerAttrs, part)"
            :class="[
              triggerClasses,
              'justify-between',
              disabled && 'cursor-not-allowed',
              hasLabeling ? 'w-full' : null,
              hasLabeling ? null : (attrs.class as any),
            ]"
            :style="hasLabeling ? null : (attrs.style as any)"
            :data-state="state"
            :data-variant="variant"
            :data-size="size"
            :data-disabled="disabled ? '' : undefined"
            :data-invalid="hasError ? 'true' : undefined"
            :data-required="required ? 'true' : undefined"
            :id="inputId"
            aria-haspopup="listbox"
            :aria-invalid="hasError || undefined"
            :aria-errormessage="hasError ? errorMessageId : undefined"
            :aria-describedby="describedBy"
            :aria-required="required || undefined"
          >
            <!--
          Prefix precedence on the trigger:
            1. `#prefix` slot, when provided, owns the entire prefix area
               regardless of selection count. Use it for aggregate
               visuals like stacked avatars across multiple selections.
            2. otherwise: exactly one selected + `#item-prefix` → reuse
               the list's per-item prefix renderer so the trigger
               matches the dropdown row.
            3. otherwise: exactly one selected + `option.icon` → auto-render
               the icon.
            4. otherwise: nothing.
        -->
            <slot v-if="$slots.prefix" name="prefix" v-bind="slotProps" />
            <template v-else-if="singleSelectedOption && $slots['item-prefix']">
              <slot
                name="item-prefix"
                v-bind="{
                  item: singleSelectedOption,
                  query: '',
                  selected: true,
                }"
              />
            </template>
            <OptionIcon
              v-else-if="singleSelectedOption?.icon"
              :icon="singleSelectedOption.icon"
            />

            <span class="grid min-w-0 flex-1 text-start font-normal">
              <span
                :class="[
                  'col-start-1 row-start-1 max-w-full truncate',
                  !selectedOptions.length && 'text-ink-gray-4',
                ]"
              >
                <slot
                  name="summary"
                  v-bind="{
                    ...slotProps,
                    summary: triggerSummary,
                  }"
                  >{{ triggerSummary }}</slot
                >
              </span>
              <span
                v-if="!$slots.summary"
                aria-hidden="true"
                class="multi-select-trigger-sizer col-start-1 row-start-1"
                :data-width-text="triggerSizingText"
              />
            </span>

            <slot name="suffix" v-bind="slotProps">
              <span
                data-slot="chevron"
                :class="[
                  'lucide-chevron-down size-4 shrink-0 text-ink-gray-4 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]',
                  open && 'rotate-180',
                ]"
              />
            </slot>
          </button>
        </template>
      </ComboboxTrigger>

      <ComboboxContent
        ref="content"
        data-selection
        :data-state="state"
        :data-variant="variant"
        :data-size="size"
        :data-loading="loading ? '' : undefined"
        class="z-[100] min-w-[--anchor-width] overflow-visible"
        :container="container"
        :anchor="open ? refElement(triggerRef) : null"
        :side="physicalSide(side)"
        :align="align"
        :side-offset="offset"
      >
        <PopoverPanel>
          <!-- Without a search box the arrow keys still need a field. -->
          <ComboboxInput
            v-if="hideSearch"
            autofocus
            readonly
            :aria-label="placeholder"
            class="sr-only"
          />
          <div
            v-if="!hideSearch"
            data-slot="search"
            class="flex items-center gap-2 border-b border-outline-gray-1 px-3"
          >
            <slot
              v-if="$slots['search-prefix']"
              name="search-prefix"
              v-bind="searchSlotProps"
            />
            <ComboboxInput
              ref="searchInput"
              :id="`${inputId}-search-input`"
              autofocus
              :placeholder="placeholder"
              class="min-w-0 flex-1 border-0 bg-transparent px-0 py-2 text-base text-ink-gray-8 outline-none placeholder:text-ink-gray-4 focus:ring-0"
            >
              <template #render="{ props: part }">
                <input v-bind="part" data-slot="input" />
              </template>
            </ComboboxInput>
            <Spinner v-if="loading" class="size-4 shrink-0 text-ink-gray-5" />
            <slot
              v-if="$slots['search-suffix']"
              name="search-suffix"
              v-bind="searchSlotProps"
            />
          </div>

          <MultiSelectResults
            v-bind="listAttrs"
            :groups="filteredGroups"
            :size="size"
            :query="typedQuery"
            :selected-values="safeModel"
            :loading="loading"
            :hide-search="hideSearch"
            :empty-text="emptyText"
            :show-empty="showEmpty"
            :slot-fns="slotFns"
          />

          <template v-if="$slots.footer">
            <div data-slot="footer">
              <slot
                name="footer"
                v-bind="{
                  ...slotProps,
                  selectAll,
                }"
              />
            </div>
          </template>
          <div
            v-else
            data-slot="footer"
            class="flex items-center justify-between gap-2 border-t border-outline-gray-1 px-2 py-1.5"
          >
            <Button
              v-if="safeModel.length > 0"
              variant="ghost"
              size="sm"
              @click="clear"
            >
              Clear All
            </Button>
            <Button
              v-if="!allSelected"
              variant="ghost"
              size="sm"
              class="ms-auto"
              @click="selectAll"
            >
              Select All
            </Button>
          </div>
        </PopoverPanel>
      </ComboboxContent>
    </ComboboxRoot>
    <InputDescription
      v-if="showDescription || $slots.description"
      :id="descriptionId"
      :description="description"
    >
      <slot v-if="$slots.description" name="description" />
    </InputDescription>
    <InputError v-if="hasError" :id="errorMessageId" :lines="errorLines" />
  </LabelingWrapper>
</template>

<style scoped>
[data-highlighted],
[data-state='checked'] {
  outline: none !important;
}

.multi-select-trigger-sizer::after {
  content: attr(data-width-text);
  display: block;
  height: 0;
  overflow: hidden;
  white-space: pre;
  visibility: hidden;
}
</style>
