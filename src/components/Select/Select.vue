<script setup lang="ts">
import { computed, ref, useAttrs, watch } from 'vue'
import { physicalSide } from '../../utils/document'
import { useInputLabeling } from '../../composables/useInputLabeling'
import { useReactiveSlots } from '../../composables/useReactiveSlots'
import { usePopupContainer } from '../../composables/usePopupContainer'
import type { SelectionExposed } from '../shared/selection/types'
import type {
  SelectItemSlotProps,
  SelectNormalizedOption,
  SelectOption,
  SelectOptionValue,
  SelectProps,
  SelectSlotProps,
  SelectSlots,
} from './types'
import ItemListRow from '../ItemListRow/ItemListRow.vue'
import {
  InputDescription,
  InputError,
  InputLabel,
  LabelingWrapper,
} from '../InputLabeling'
import {
  Select as SelectRoot,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectList,
  SelectTrigger,
} from '@ui-sdk/vue/select'
import OptionIcon from '../shared/selection/OptionIcon.vue'
import { valueKey } from '../shared/selection/utils'
import PopoverPanel from '../shared/popover/PopoverPanel.vue'
import {
  checkedItemClasses,
  inputFontSizeClasses,
  itemClasses,
  itemRootSizeClasses,
  toItemListSize,
  triggerBaseClasses,
  triggerContentPaddingClasses,
  triggerSizeClasses,
  triggerVariantClasses,
} from './utils'
import { withInvalidBorder } from '../../utils/invalidBorder'

defineOptions({
  inheritAttrs: false,
})

// No `default`. A `defineModel` default does not reach the parent, so a
// `v-model` holding `undefined` would leave the parent at `undefined` while
// this component read `null`, and the caller's `v === null` check would never
// fire. Nothing is emitted on mount. The component normalizes `undefined` to
// `null` where it reads the value, and `clear()` emits `null` (INP-Q2).
const model = defineModel<SelectOptionValue | null>()
const open = defineModel<boolean>('open', { default: false })

const props = withDefaults(defineProps<SelectProps>(), {
  size: 'sm',
  variant: 'subtle',
  placeholder: 'Select option',
  options: () => [],
  emptyText: 'No options',
})

const { container, mounted } = usePopupContainer(() => props.portalTo)

const attrs = useAttrs()
const slots = useReactiveSlots<SelectSlots>()

const triggerRef = ref<HTMLButtonElement | null>(null)
const state = computed(() => (open.value ? 'open' : 'closed'))

// ui-sdk keeps a hidden list in the page once the trigger was hovered. Render it
// only from opening until it has closed.
const rendered = ref(open.value)
watch(open, (isOpen) => {
  if (isOpen) rendered.value = true
})

/**
 * Select's default is item-aligned — the menu is anchored over the trigger so
 * the selected row lands on the value, macOS-style — and `spec/selection.md`
 * commits to that staying the default for callers who never pass positioning
 * props. The moment any of them is set, the menu opens beside the trigger.
 */
const usesPopupPosition = computed(
  () =>
    props.side !== undefined ||
    props.align !== undefined ||
    props.offset !== undefined,
)

const side = computed(() => props.side ?? 'bottom')
const align = computed(() => props.align ?? 'start')
const offset = computed(() => props.offset ?? 4)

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

/**
 * What the hidden native `<select>` gets. It is what a form submits, validates
 * and autofills; ui-sdk's own hidden control is a text input.
 */
const formAttrs = computed(() => ({
  name: attrs.name as string | undefined,
  autocomplete: attrs.autocomplete as string | undefined,
  required: props.required || undefined,
}))
const hasFormControl = computed(
  () => formAttrs.value.name !== undefined || props.required,
)

function onAutofill(event: Event) {
  const text = (event.target as HTMLSelectElement).value
  const option = selectOptions.value.find((o) => String(o.value) === text)
  if (option) model.value = option.value
}

const triggerAttrs = computed(() => {
  const {
    class: _class,
    style: _style,
    name: _name,
    autocomplete: _autocomplete,
    ...rest
  } = attrs

  return rest
})

const itemSize = computed(() => toItemListSize(props.size))

const itemRootClasses = computed(() => itemRootSizeClasses(props.size))

const triggerContentPadding = computed(() =>
  triggerContentPaddingClasses(props.size),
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

function normalizeOption(option: SelectOption): SelectNormalizedOption | null {
  if (!option) return null

  const normalized =
    typeof option === 'string' ? { label: option, value: option } : option

  if (normalized.value === undefined || normalized.value === null) {
    return null
  }

  return normalized
}

const selectOptions = computed(() => {
  return (props.options || [])
    .map(normalizeOption)
    .filter((option): option is SelectNormalizedOption => Boolean(option))
})

/** The model with `undefined` read as the empty value (INP-Q2). */
const currentValue = computed<SelectOptionValue | null>(
  () => model.value ?? null,
)

const selectedOption = computed(() => {
  return (
    selectOptions.value.find((option) => option.value === currentValue.value) ??
    null
  )
})

function clear() {
  // `null`, not `undefined`: an empty value survives JSON, and it is what a
  // Frappe empty field holds. Combobox uses the same one (INP-Q2).
  model.value = null
}

function setOpen(value: boolean) {
  if (props.disabled && value) return
  open.value = value
}

function close() {
  setOpen(false)
}

function focus(options?: FocusOptions) {
  triggerRef.value?.focus(options)
}

// Shared shape for the #trigger, #prefix, #suffix, and #footer slots. `clear`
// and `setOpen` are exposed alongside the read-only fields so slot content can
// drive the selection and the menu without a reference to the parent's state.
const controlSlotProps = computed<SelectSlotProps>(() => ({
  open: open.value,
  disabled: Boolean(props.disabled),
  selectedOption: selectedOption.value,
  clear,
  setOpen,
  close,
}))

function isBlank(value: unknown) {
  return value === '' || value === null || value === undefined
}

const showPlaceholderForSelected = computed(() => {
  if (!selectedOption.value) return false
  return (
    isBlank(selectedOption.value.value) && isBlank(selectedOption.value.label)
  )
})

const displayValue = computed(() => {
  if (showPlaceholderForSelected.value) return props.placeholder
  return selectedOption.value?.label || ''
})

// Text the hidden sizer reserves trigger width for: the current value (or
// placeholder when unselected). The trigger hugs the selection, so the
// item-aligned dropdown — anchored over the trigger — expands outward to fit
// longer options (Linear-style). Trigger width shifts as the value changes.
const selectSizingText = computed(() => displayValue.value || props.placeholder)

// Return type is annotated, not inferred: `SelectSlots` keys its dynamic
// entries as `` `item-${string}` ``, and a plain inferred `string` cannot
// index that.
function getOptionSlotName(
  option: SelectNormalizedOption,
): `item-${string}` | undefined {
  return option.slot ? `item-${option.slot}` : undefined
}

/**
 * A per-option `slot` is more specific than the generic `#item` slot, so it
 * keeps the default row shell and fills the label region instead of handing
 * the whole row to `#item`. Mirrors MultiSelect / Combobox precedence.
 */
function usesDynamicItemSlot(option: SelectNormalizedOption) {
  const name = getOptionSlotName(option)
  return Boolean(name && slots[name])
}

function getItemSlotProps(option: SelectNormalizedOption): SelectItemSlotProps {
  return { item: option, selected: option.value === currentValue.value }
}

function getOptionKey(option: SelectNormalizedOption, index: number) {
  return `${index}:${typeof option.value}:${String(option.value)}`
}

defineSlots<SelectSlots>()

const exposed: SelectionExposed = {
  /** Clears the selection and sets the model to `null`. */
  clear,
  /** Moves focus to the trigger. */
  focus,
}
defineExpose(exposed)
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
    <SelectRoot
      :value="currentValue"
      :open="mounted && open"
      :disabled="disabled"
      :item-to-value="valueKey"
      :modal="true"
      @value-change="model = $event as SelectOptionValue"
      @open-change="open = $event"
      @open-change-complete="rendered = $event"
    >
      <SelectTrigger
        :id="inputId"
        :data-state="state"
        v-bind="triggerAttrs"
        :class="[
          triggerClasses,
          hasLabeling ? 'w-full' : null,
          hasLabeling ? null : (attrs.class as any),
        ]"
        :style="hasLabeling ? null : (attrs.style as any)"
        :aria-invalid="hasError || undefined"
        :aria-errormessage="hasError ? errorMessageId : undefined"
        :aria-describedby="describedBy"
        :aria-required="required || undefined"
        :data-invalid="hasError ? 'true' : undefined"
        :data-required="required ? 'true' : undefined"
      >
        <template #render="{ props: part }">
          <button ref="triggerRef" v-bind="part">
            <template v-if="$slots.trigger">
              <slot name="trigger" v-bind="controlSlotProps" />
              <!--
          Invisible value text behind a custom trigger. It deliberately carries
          no `data-slot`: it is internal and free to change.
        -->
              <div
                :class="[
                  'pointer-events-none absolute inset-0 flex items-center overflow-hidden',
                  triggerContentPadding,
                ]"
                aria-hidden="true"
              >
                <span
                  class="max-w-full truncate leading-tighter opacity-0"
                  :data-value="selectSizingText"
                />
              </div>
            </template>
            <template v-else>
              <!--
          Prefix precedence on the trigger:
            1. selected + `#item-prefix` slot → reuse the list's per-item
               prefix renderer so the trigger matches the dropdown row
               without a second slot definition.
            2. selected + `option.icon` → auto-render the icon (lucide
               string / emoji / component).
            3. not selected + `#prefix` slot → user's placeholder affordance.
        -->
              <template v-if="selectedOption && slots['item-prefix']">
                <slot
                  name="item-prefix"
                  v-bind="getItemSlotProps(selectedOption)"
                />
              </template>
              <OptionIcon
                v-else-if="selectedOption?.icon"
                :icon="selectedOption.icon"
              />
              <slot v-else name="prefix" v-bind="controlSlotProps" />

              <div class="grid min-w-0 text-start truncate">
                <span
                  class="col-start-1 row-start-1 max-w-full truncate leading-tighter"
                  :class="{ 'text-ink-gray-4': showPlaceholderForSelected }"
                  >{{ selectSizingText }}</span
                >
                <span
                  aria-hidden="true"
                  class="select-trigger-sizer col-start-1 row-start-1"
                  :data-width-text="selectSizingText"
                />
              </div>

              <slot name="suffix" v-bind="controlSlotProps">
                <span
                  data-slot="chevron"
                  class="lucide-chevron-down ms-auto size-4 shrink-0 text-ink-gray-4"
                />
              </slot>
            </template>
          </button>
        </template>
      </SelectTrigger>

      <SelectContent
        v-if="rendered"
        class="z-[100] max-h-[--available-height] overflow-visible"
        :class="
          usesPopupPosition
            ? 'min-w-[--anchor-width]'
            : // Wide enough for the row's text to sit on the trigger's.
              'min-w-[calc(var(--anchor-width)+8px)]'
        "
        :data-state="state"
        :container="container"
        :align-item-with-trigger="!usesPopupPosition"
        :side="physicalSide(side)"
        :align="align"
        :align-offset="usesPopupPosition ? 0 : -4"
        :side-offset="offset"
      >
        <!--
          The panel never scales in. That matters most here: the menu is
          anchored item-aligned *over* the trigger, so a scale/translate
          entrance reads as a glitch. The ~80ms opacity fade that remains
          masks the 1-frame position-settle.
        -->
        <PopoverPanel role="presentation" class="flex max-h-[inherit] flex-col">
          <SelectList class="flex min-h-0 flex-col overflow-y-auto p-1">
            <div
              v-if="!selectOptions.length"
              data-slot="empty"
              class="px-2 py-1.5 text-base text-ink-gray-5"
            >
              <slot name="empty">{{ emptyText }}</slot>
            </div>

            <template v-else>
              <SelectItem
                v-for="(option, index) in selectOptions"
                :key="getOptionKey(option, index)"
                :disabled="option.disabled"
                :value="option.value"
                :label="option.label"
                :data-state="
                  option.value === currentValue ? 'checked' : 'unchecked'
                "
                :class="[itemClasses, checkedItemClasses, itemRootClasses]"
              >
                <!--
                  Full-row takeover precedence:
                    1. a per-option `slot` matching an `#item-<slot>` template
                       slot → default row shell with that slot filling the
                       label region (handled below).
                    2. global `#item` template slot → replaces the whole row.
                    3. default row shell.

                -->
                <div
                  v-if="slots.item && !usesDynamicItemSlot(option)"
                  class="w-full min-w-0"
                >
                  <slot name="item" v-bind="getItemSlotProps(option)" />
                </div>

                <ItemListRow
                  v-else
                  :size="itemSize"
                  :selected="option.value === currentValue"
                  :disabled="option.disabled"
                >
                  <template #prefix>
                    <!--
                      v-if chain (not unconditional slot + v-if icon) so that
                      with neither a consumer `#item-prefix` slot nor an
                      `option.icon`, the prefix template renders only
                      comment vnodes. Otherwise the unconditional `<slot>` /
                      `<OptionIcon>` leaves a real vnode in the tree,
                      `hasRenderableContent` returns true, and ItemListRow
                      paints an empty prefix container — visible as a
                      stray left gap from the parent's `gap-2`.

                      Auto-render `option.icon` when the consumer doesn't
                      provide `#item-prefix`. `lucide-*` strings route
                      through the Tailwind plugin; component values render
                      directly.
                    -->
                    <slot
                      v-if="slots['item-prefix']"
                      name="item-prefix"
                      v-bind="getItemSlotProps(option)"
                    />
                    <OptionIcon v-else-if="option.icon" :icon="option.icon" />
                  </template>

                  <template #label>
                    <div class="min-w-0">
                      <slot
                        v-if="usesDynamicItemSlot(option)"
                        :name="getOptionSlotName(option)!"
                        v-bind="getItemSlotProps(option)"
                      />
                      <slot
                        v-else
                        name="item-label"
                        v-bind="getItemSlotProps(option)"
                      >
                        <div class="truncate leading-tighter">
                          {{ option.label }}
                        </div>
                        <div
                          v-if="option.description"
                          class="truncate text-p-sm text-ink-gray-5"
                        >
                          {{ option.description }}
                        </div>
                      </slot>
                    </div>
                  </template>

                  <template #suffix>
                    <slot
                      name="item-suffix"
                      v-bind="getItemSlotProps(option)"
                    />
                    <SelectItemIndicator
                      class="ms-1 inline-flex items-center justify-center"
                    >
                      <span class="lucide-check size-4 text-ink-gray-6" />
                    </SelectItemIndicator>
                  </template>
                </ItemListRow>
              </SelectItem>
            </template>
          </SelectList>

          <div v-if="$slots.footer" data-slot="footer">
            <slot name="footer" v-bind="controlSlotProps" />
          </div>
        </PopoverPanel>
      </SelectContent>
    </SelectRoot>
    <select
      v-if="hasFormControl"
      v-bind="formAttrs"
      class="sr-only"
      tabindex="-1"
      aria-hidden="true"
      :disabled="disabled"
      :value="currentValue ?? ''"
      @change="onAutofill"
    >
      <option v-if="currentValue === null" value="" />
      <option
        v-for="(option, index) in selectOptions"
        :key="getOptionKey(option, index)"
        :value="option.value"
        :disabled="option.disabled"
      >
        {{ option.label }}
      </option>
    </select>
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
/*
 * Block interaction with the content while it plays its exit animation.
 * PopoverPanel's motion CSS owns the animation; this pointer-events guard
 * lived on the old `[data-selection]` content element and is preserved here.
 */
[data-slot='select-content'][data-state='closed'] {
  pointer-events: none;
}

[data-highlighted],
[data-state='checked'] {
  outline: none !important;
}

/*
 * The outer item row paints its own bg via data-[highlighted] /
 * data-[state=checked] utilities — including the combined hover+selected
 * state. Clear ItemListRow's own bg so the outer color always shows
 * through; text emphasis on selected stays.
 */
[data-slot='select-item'] [data-slot='item-list-row'] {
  background-color: transparent;
}

.select-trigger-sizer::after {
  content: attr(data-width-text);
  display: block;
  height: 0;
  overflow: hidden;
  white-space: pre;
  visibility: hidden;
}
</style>
