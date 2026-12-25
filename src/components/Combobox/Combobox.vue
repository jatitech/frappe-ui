<script setup lang="ts">
import { computed, ref, useAttrs, useTemplateRef, watch } from 'vue'
import type { ChangeDetails } from '@ui-sdk/core'
import {
  Combobox as ComboboxRoot,
  ComboboxContent,
  ComboboxInput,
  ComboboxTrigger,
} from '@ui-sdk/vue/combobox'
import { physicalSide } from '../../utils/document'
import { AsChild, refElement } from '../shared/AsChild'
import OptionIcon from '../shared/selection/OptionIcon.vue'
import PopoverPanel from '../shared/popover/PopoverPanel.vue'
import ComboboxResults from './ComboboxResults.vue'
import { readMenuMaxWidth } from '../Menu/utils'
import { useInputLabeling } from '../../composables/useInputLabeling'
import { useReactiveSlots } from '../../composables/useReactiveSlots'
import { usePopupContainer } from '../../composables/usePopupContainer'
import { announceEmpty } from '../shared/selection/announceEmpty'
import { useTriggerFocusReturn } from '../shared/selection/useTriggerFocusReturn'
import { useFilteredGroups } from '../shared/selection/useFilteredGroups'
import { rankMatch } from '../../utils/rankMatch'
import { useIsModelBound } from '../shared/selection/useIsModelBound'
import {
  InputDescription,
  InputError,
  InputLabel,
  LabelingWrapper,
} from '../InputLabeling'
import type {
  ComboboxEmits,
  ComboboxOptionValue,
  ComboboxProps,
  ComboboxSearchSlotProps,
  ComboboxSelectableOption,
  ComboboxSlots,
  ComboboxControlSlotProps,
} from './types'
import type { SelectionExposed } from '../shared/selection/types'
import {
  buildCustomOptionContext,
  customOptionIsVisible,
  inputClasses,
  inputFontSizeClasses,
  isSelectableOption,
  itemKey,
  matchesCustomOption,
  matchesSelectableOption,
  normalizeComboboxOptions,
  triggerBaseClasses,
  triggerSizeClasses,
  triggerVariantClasses,
} from './utils'
import type {
  NormalizedGroup,
  NormalizedItem,
  NormalizedSelectableOption,
} from './utils'
import { withInvalidBorder } from '../../utils/invalidBorder'

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(defineProps<ComboboxProps>(), {
  options: () => [],
  trigger: 'input',
  variant: 'subtle',
  size: 'sm',
  placeholder: 'Select option',
  disabled: false,
  openOnFocus: false,
  openOnClick: true,
  side: 'bottom',
  align: 'start',
  offset: 4,
  loading: false,
  emptyText: 'No results',
  hideSearch: false,
  filterable: true,
})

const { container, mounted } = usePopupContainer(() => props.portalTo)

const emit = defineEmits<ComboboxEmits>()
const attrs = useAttrs()
const slots = useReactiveSlots<ComboboxSlots>()

// `ComboboxResults` dispatches on dynamic names (`item-${slot}`), which the
// enumerated `ComboboxSlots` cannot express. Same object, so reads still go
// through the proxy.
const slotFns = slots as Record<string, ((props?: any) => any) | undefined>

// No `default`. A `defineModel` default stays inside the component, so a
// `v-model` holding `undefined` would leave the parent at `undefined` while
// this component read `null`. `currentValue` reads both as the empty value,
// `clear()` emits `null`, and nothing is emitted on mount (INP-Q2). Select
// does the same.
const model = defineModel<ComboboxOptionValue | null>()
// Documented on `open` in `./types.ts`. A JSDoc block here would be appended
// to that description by `propsgen`, not replace it.
const open = defineModel<boolean>('open', { default: false })
// Optional outside-in control of the search box. Unbound, `defineModel` keeps
// the value local, so `v-model:query` is never required. Documented on `query`
// in `./types.ts`.
const query = defineModel<string>('query', { default: '' })
// Bound, the query is the consumer's — the component never resets it on its
// own (see `skipInitialDisplaySync` and the open watcher below).
const isQueryBound = useIsModelBound('query')

const inputRef = useTemplateRef('inputRef')
const searchInputRef = useTemplateRef('searchInputRef')
const contentRef = useTemplateRef('contentRef')
const shellRef = useTemplateRef<HTMLElement>('shellRef')
const triggerRef = useTemplateRef('triggerRef')

// The portaled popover cannot inherit `--menu-max-width`; copy it on open, as Dropdown does.
const maxWidth = computed(() =>
  open.value ? readMenuMaxWidth(anchorElement() ?? undefined) : undefined,
)
const hasTypedSinceOpen = ref(false)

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

const hasLabeling = computed(() => {
  return Boolean(
    props.label ||
    props.description ||
    hasError.value ||
    slots.label ||
    slots.description,
  )
})

const inputAriaAttrs = computed(() => ({
  'aria-invalid': hasError.value || undefined,
  'aria-errormessage': hasError.value ? errorMessageId.value : undefined,
  'aria-describedby': describedBy.value,
  'aria-required': props.required || undefined,
}))

const inputAttrs = computed(() => {
  const { class: _class, style: _style, autocomplete, ...rest } = attrs
  return { autocomplete: (autocomplete as string) ?? 'off', ...rest }
})

const normalizedGroups = computed(() => normalizeComboboxOptions(props.options))

const allSelectableOptions = computed(() =>
  normalizedGroups.value.flatMap((group) =>
    group.options.filter(isSelectableOption),
  ),
)

/** The model with `undefined` read as the empty value (INP-Q2). */
const currentValue = computed<ComboboxOptionValue | null>(
  () => model.value ?? null,
)

const selectedOption = computed<NormalizedSelectableOption | null>(() => {
  if (currentValue.value === null) return null
  return (
    allSelectableOptions.value.find(
      (option) => option.value === currentValue.value,
    ) ?? null
  )
})

const displayValue = computed(() => {
  if (selectedOption.value) return selectedOption.value.label
  return currentValue.value === null ? '' : String(currentValue.value)
})

// The button trigger shows the placeholder when the model is `null`, or `''`
// with no `''` option to name it. A value that is not in the loaded options
// shows as text, the same as in input mode.
const showsPlaceholder = computed(
  () => !selectedOption.value && displayValue.value === '',
)

const triggerClasses = computed(() => [
  triggerBaseClasses,
  triggerSizeClasses(props.size),
  inputFontSizeClasses(props.size),
  withInvalidBorder(
    triggerVariantClasses(props.variant, Boolean(props.disabled)),
    hasError.value && !props.disabled,
  ),
])

const resolvedInputClasses = computed(() => [
  inputClasses,
  inputFontSizeClasses(props.size),
])

// The query exposed to item slots and custom-option handlers — empty unless
// the user has actually typed since opening. Without this, a committed
// label (e.g. "Alex Rivera") leaks into the slot context as if it were
// a search term.
const typedQuery = computed(() => (hasTypedSinceOpen.value ? query.value : ''))

// Button mode covers two paths: caller-provided `#trigger` slot, or the
// built-in button trigger selected via `trigger="button"`. In both cases
// the search input moves into the popover.
const isButtonMode = computed(
  () => Boolean(slots.trigger) || props.trigger === 'button',
)

const filteredGroups = useFilteredGroups<NormalizedItem, NormalizedGroup>({
  groups: normalizedGroups,
  open,
  hasTypedSinceOpen,
  query,
  filterable: () => props.filterable ?? true,
  // `matches` is the client-side query filter — it runs only once the user
  // types and is switched off by `filterable: false`. Both row kinds go
  // through it, including custom rows that declare no `condition` (their
  // label substring match is ordinary filtering, not declared visibility).
  matches: (item, q) =>
    item.type === 'custom'
      ? matchesCustomOption(item, q)
      : matchesSelectableOption(item, q),
  // custom action rows keep their place; options rank by how well they match
  rank: (item, q) => (item.type === 'custom' ? null : rankMatch(item.label, q)),
  // `alwaysMatch` carries consumer-declared visibility: a custom row's
  // `condition` is authoritative and runs even before the user types, so it
  // is deliberately unaffected by `filterable`.
  alwaysMatch: (item) =>
    item.type !== 'custom' || customOptionIsVisible(item, typedQuery.value),
})

const hasVisibleItems = computed(() => filteredGroups.value.length > 0)

const announcement = computed(() => announceEmpty(props.emptyText))

const state = computed(() => (open.value ? 'open' : 'closed'))

const showEmpty = computed(() => !props.loading && !hasVisibleItems.value)

// Clears the selection, and nothing else — same meaning as `clear()` on Select
// and MultiSelect. The query is left alone: in input mode the display-sync
// watcher below already follows the model down to an empty input, and in
// button mode the query is a separate filter that the user still owns.
function clear() {
  model.value = null
  emit('update:selectedOption', null)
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
  // Clearing the query restores the "hasn't typed since opening" state.
  hasTypedSinceOpen.value = value !== ''
}

// Shared shape for the #trigger, #prefix, #suffix, and #footer slots. `clear`
// and `setOpen` are exposed alongside the read-only fields so consumers
// can wire clear / open affordances (e.g. a custom #trigger or an inline
// button in #suffix) without hoisting into #trigger or managing the model
// and open state themselves.
const controlSlotProps = computed<ComboboxControlSlotProps>(() => ({
  open: open.value,
  disabled: Boolean(props.disabled),
  query: typedQuery.value,
  selectedOption: selectedOption.value,
  displayValue: displayValue.value,
  clear,
  setOpen,
  close,
}))

const searchSlotProps = computed<ComboboxSearchSlotProps>(() => ({
  query: typedQuery.value,
  setQuery,
  disabled: Boolean(props.disabled),
  focus: focusSearch,
}))

function commitSelectableOption(option: NormalizedSelectableOption) {
  model.value = option.value
  emit('update:selectedOption', option)
  query.value = option.label
  hasTypedSinceOpen.value = false
}

function handleQueryChange(value: string, details: ChangeDetails) {
  // ui-sdk also writes the query when an option is picked or the list closes.
  // The watchers below own those.
  if (details.reason !== 'input-change') return details.cancel()

  query.value = value
  hasTypedSinceOpen.value = true

  // In input mode the input IS the selected-value display, so clearing it
  // clears the model. In button mode the input lives in the popover and is
  // only a filter — emptying it must not wipe the selection.
  if (value === '' && !isButtonMode.value) clear()
}

// ui-sdk sends the value before it closes the list. Closing resets the query,
// and options derived from the query can then drop the picked option.
function handleValueChange(
  item: NormalizedItem | null,
  details: ChangeDetails,
) {
  // `handleQueryChange` clears the model, also for a value no option has.
  if (!item) return details.cancel()
  if (isSelectableOption(item)) return commitSelectableOption(item)

  details.cancel()
  item.onClick(buildCustomOptionContext(typedQuery.value))
  keepOpen = Boolean(item.keepOpen)
}

// Set while ui-sdk handles the press on a custom row, which ends in a close.
let keepOpen = false

function handleOpenChange(value: boolean, details: ChangeDetails) {
  const target = details.event?.target
  const keep = keepOpen && details.reason === 'item-press'
  keepOpen = false
  const opensFromInput = value && target === toElement(inputRef.value)
  const pressedShell =
    details.reason === 'outside-press' &&
    target instanceof Node &&
    shellRef.value?.contains(target)

  if (
    keep ||
    pressedShell ||
    (opensFromInput && details.reason === 'trigger-press' && !props.openOnClick)
  )
    return details.cancel()

  setOpen(value)
}

function handleInputFocus(event: FocusEvent) {
  emit('focus', event)
  if (props.openOnFocus) setOpen(true)
}

const toElement = refElement

const itemLabel = (item: NormalizedItem) => item.label

/** What the list is positioned against. */
function anchorElement() {
  return isButtonMode.value ? toElement(triggerRef.value) : shellRef.value
}

useTriggerFocusReturn(open, contentRef, () =>
  isButtonMode.value ? toElement(triggerRef.value) : null,
)

/** Focuses the in-popover search input (button mode, popover open). */
function focusSearch(options?: FocusOptions) {
  toElement(searchInputRef.value)?.focus(options)
}

/**
 * Focuses the combobox's control: the in-popover search input when button
 * mode has it mounted, otherwise the trigger (button mode) or the input
 * (input mode).
 */
function focus(options?: FocusOptions) {
  const target = isButtonMode.value
    ? (toElement(searchInputRef.value) ?? toElement(triggerRef.value))
    : toElement(inputRef.value)

  target?.focus(options)
}

// A consumer-supplied `query` owns the input text on first render; without
// this the immediate sync below would overwrite it with the (usually empty)
// display value.
let skipInitialDisplaySync = query.value !== ''

watch(
  () => displayValue.value,
  (value) => {
    const skip = skipInitialDisplaySync
    skipInitialDisplaySync = false

    // Button mode keeps query decoupled — input is just a filter, the trigger
    // shows the selected value independently.
    if (isButtonMode.value || skip) return
    if (!open.value || !hasTypedSinceOpen.value) query.value = value
  },
  { immediate: true },
)

watch(open, (isOpen, wasOpen) => {
  if (isOpen === wasOpen) return

  if (isOpen) {
    if (!isButtonMode.value) return
    // On open in button mode, start the filter fresh — no leftover label
    // like "In Progress" in the search input. A bound query is the
    // consumer's, so it survives instead; treat it as an active filter so the
    // search box and the list agree. (Input mode is untouched: there the
    // query IS the display value and follows the model, not the open state.)
    if (isQueryBound()) hasTypedSinceOpen.value = query.value !== ''
    else query.value = ''
    return
  }

  hasTypedSinceOpen.value = false
  // Input mode: the input is the value display, so it goes back to showing the
  // committed label — that is model sync, not a reset, and it applies to a
  // bound query too. Button mode's clear is a plain reset, so it is skipped
  // when the consumer owns the query.
  if (!isButtonMode.value) query.value = displayValue.value
  else if (!isQueryBound()) query.value = ''
})

// Same reasoning as the open watcher, for a combobox that mounts already open:
// a consumer-seeded query in button mode is an active filter from the start.
// Input mode is excluded because there a non-empty query may just be the
// committed label, which must not filter the list to itself.
if (isButtonMode.value && isQueryBound() && query.value !== '') {
  hasTypedSinceOpen.value = true
}

defineExpose<SelectionExposed>({
  /**
   * Clears the current selection (sets the model to `null`). In
   * `trigger="button"` mode the typed search query stays. In
   * `trigger="input"` mode the input empties, because there it shows the
   * selected option's label.
   */
  clear,
  /**
   * Moves focus to the input in `trigger="input"` mode, and to the button in
   * `trigger="button"` mode. While the popover's search input is showing, it
   * focuses that instead.
   */
  focus,
})
defineSlots<ComboboxSlots>()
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
    >
      <template v-if="$slots.label" #default="slotProps">
        <slot name="label" v-bind="slotProps" />
      </template>
    </InputLabel>
    <div :class="hasLabeling ? null : 'contents'">
      <ComboboxRoot
        :value="selectedOption"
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
        @open-change="handleOpenChange"
      >
        <!--
      Two trigger modes, picked automatically:
        1. Default (`trigger="input"`): the trigger IS the search input.
        2. Button mode (`trigger="button"` or `#trigger` slot provided):
           caller's button — or the built-in auto-wired Button — opens the
           popover; the search input moves into the popover header.
    -->
        <template v-if="isButtonMode">
          <ComboboxTrigger ref="triggerRef">
            <template #render="{ props: part }">
              <AsChild v-if="$slots.trigger" v-bind="part" :data-state="state">
                <slot name="trigger" v-bind="controlSlotProps" />
              </AsChild>

              <!--
          Rendered as a raw `<button>` (not the `<Button>` component) so
          the prefix / label / chevron are direct flex children and
          `justify-between` + label `flex-1` align cleanly. Wrapping in
          `<Button>` would put the label inside Button's own default-slot
          `<span>`, which is content-sized and would center the label in
          `w-full` buttons.
        -->
              <button
                v-else
                v-bind="{ ...part, ...inputAriaAttrs }"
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
                :data-invalid="hasError ? 'true' : undefined"
                :data-required="required ? 'true' : undefined"
                :id="inputId"
                aria-haspopup="listbox"
              >
                <!--
            Prefix precedence on the trigger:
              1. selected + `#item-prefix` slot → reuse the list's per-item
                 prefix renderer so the trigger matches the dropdown row
                 without a second slot definition.
              2. selected + `option.icon` → auto-render the icon (lucide
                 string / emoji / component).
              3. not selected + `#prefix` slot → user's placeholder affordance.
          -->
                <template v-if="selectedOption && $slots['item-prefix']">
                  <slot
                    name="item-prefix"
                    v-bind="{
                      item: selectedOption,
                      query: '',
                      selected: true,
                    }"
                  />
                </template>
                <OptionIcon
                  v-else-if="selectedOption?.icon"
                  :icon="selectedOption.icon"
                />
                <slot
                  v-else-if="!selectedOption && $slots.prefix"
                  name="prefix"
                  v-bind="controlSlotProps"
                />

                <span
                  :class="[
                    'min-w-0 flex-1 truncate text-start font-normal leading-tighter',
                    showsPlaceholder && 'text-ink-gray-4',
                  ]"
                >
                  {{ showsPlaceholder ? placeholder : displayValue }}
                </span>

                <slot name="suffix" v-bind="controlSlotProps">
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
        </template>

        <template v-else>
          <div
            ref="shellRef"
            data-slot="combobox-trigger"
            :data-state="state"
            :data-disabled="disabled ? '' : undefined"
            :data-variant="variant"
            :data-size="size"
            :data-invalid="hasError ? 'true' : undefined"
            :data-required="required ? 'true' : undefined"
            :class="[
              triggerClasses,
              hasLabeling ? 'w-full' : null,
              hasLabeling ? null : (attrs.class as any),
            ]"
            :style="hasLabeling ? null : (attrs.style as any)"
          >
            <!--
          Prefix precedence matches button mode: selected option's
          `#item-prefix` → selected option's icon auto-render →
          user's `#prefix` slot.
        -->
            <template v-if="selectedOption && $slots['item-prefix']">
              <slot
                name="item-prefix"
                v-bind="{ item: selectedOption, query: '', selected: true }"
              />
            </template>
            <OptionIcon
              v-else-if="selectedOption?.icon"
              :icon="selectedOption.icon"
            />
            <slot v-else name="prefix" v-bind="controlSlotProps" />

            <ComboboxInput
              :id="inputId"
              ref="inputRef"
              v-bind="{ ...inputAttrs, ...inputAriaAttrs }"
              :data-variant="variant"
              :data-size="size"
              :placeholder="placeholder"
              :class="resolvedInputClasses"
              @focus="handleInputFocus"
              @blur="emit('blur', $event)"
            >
              <template #render="{ props: part }">
                <input v-bind="part" data-slot="input" />
              </template>
            </ComboboxInput>

            <slot name="suffix" v-bind="controlSlotProps">
              <ComboboxTrigger
                aria-label="Show popup"
                :data-state="state"
                class="inline-flex shrink-0 items-center justify-center text-ink-gray-4 outline-none transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] data-[state=open]:rotate-180"
              >
                <template #render="{ props: part }">
                  <button v-bind="part" data-slot="chevron">
                    <span class="lucide-chevron-down size-4 text-ink-gray-6" />
                  </button>
                </template>
              </ComboboxTrigger>
            </slot>
          </div>
        </template>

        <ComboboxContent
          ref="contentRef"
          data-selection
          :data-state="state"
          :data-variant="variant"
          :data-size="size"
          :data-loading="loading ? '' : undefined"
          class="z-[100] max-w-[var(--menu-max-width,none)] overflow-visible"
          :class="!isButtonMode && 'min-w-[--anchor-width]'"
          :style="{ '--menu-max-width': maxWidth }"
          :container="container"
          :anchor="open ? anchorElement() : null"
          :side="physicalSide(side)"
          :align="align"
          :side-offset="offset"
        >
          <PopoverPanel>
            <!-- Without a search box the arrow keys still need a field. -->
            <ComboboxInput
              v-if="isButtonMode && hideSearch"
              autofocus
              readonly
              :aria-label="placeholder"
              class="sr-only"
            />
            <!--
              The in-popover search row exists only in button mode, and
              `hideSearch` removes it entirely — the `#search-prefix` /
              `#search-suffix` slots live inside it and disappear with it.
            -->
            <div
              v-if="isButtonMode && !hideSearch"
              data-slot="search"
              class="flex items-center gap-2 border-b border-outline-gray-1 px-3"
            >
              <slot
                v-if="$slots['search-prefix']"
                name="search-prefix"
                v-bind="searchSlotProps"
              />
              <ComboboxInput
                :id="`${inputId}-search-input`"
                ref="searchInputRef"
                v-bind="inputAttrs"
                autofocus
                :placeholder="placeholder"
                class="min-w-0 flex-1 px-0 border-0 bg-transparent py-2 text-base text-ink-gray-8 outline-none placeholder:text-ink-gray-4 focus:ring-0"
                @focus="emit('focus', $event)"
                @blur="emit('blur', $event)"
              >
                <template #render="{ props: part }">
                  <input v-bind="part" data-slot="input" />
                </template>
              </ComboboxInput>
              <slot
                v-if="$slots['search-suffix']"
                name="search-suffix"
                v-bind="searchSlotProps"
              />
            </div>

            <ComboboxResults
              :groups="filteredGroups"
              :size="size"
              :query="typedQuery"
              :model="currentValue"
              :loading="loading"
              :empty-text="emptyText"
              :show-empty="showEmpty"
              :slot-fns="slotFns"
            />

            <div v-if="$slots.footer" data-slot="footer">
              <slot name="footer" v-bind="controlSlotProps" />
            </div>
          </PopoverPanel>
        </ComboboxContent>
      </ComboboxRoot>
    </div>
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

/* Block clicks while the panel plays its exit animation (the shell + open/close
   motion now come from PopoverPanel; only this component-specific rule remains). */
[data-slot='combobox-content'][data-state='closed'] {
  pointer-events: none;
}

@media (prefers-reduced-motion: reduce) {
  [data-slot='chevron'] {
    transition-duration: 0ms !important;
  }
}
</style>
