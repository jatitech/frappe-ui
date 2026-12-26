<template>
  <div :class="attrs.class as any" :style="attrs.style as any">
    <InputLabel
      v-if="props.label || $slots.label"
      :id="labelId"
      :label="props.label"
      :required="props.required"
      color="gray-7"
      :disabled="props.disabled"
      class="select-none"
    >
      <template v-if="$slots.label" #default="slotProps">
        <slot name="label" v-bind="slotProps" />
      </template>
    </InputLabel>
    <RadioGroupRoot
      ref="rootRef"
      :value="model === undefined ? null : String(model)"
      @update:value="select"
      :name="groupName"
      :disabled="props.disabled"
      :required="props.required"
      :aria-orientation="props.orientation"
      :data-orientation="props.orientation"
      :loop="props.loop"
      :aria-labelledby="labelledBy"
      :aria-describedby="describedBy"
      :aria-invalid="hasError || undefined"
      :aria-errormessage="hasError ? errorMessageId : undefined"
      :class="rootClasses"
      v-bind="{ ...dataAttrs, ...controlAttrs }"
    >
      <slot />
    </RadioGroupRoot>
    <div v-if="showDescription || hasError || $slots.description" class="mt-1">
      <InputDescription
        v-if="showDescription || $slots.description"
        :id="descriptionId"
        :description="props.description"
        :disabled="props.disabled"
      >
        <slot v-if="$slots.description" name="description" />
      </InputDescription>
      <InputError v-if="hasError" :id="errorMessageId" :lines="errorLines" />
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed, provide, ref, useAttrs } from 'vue'
import { RadioGroup as RadioGroupRoot } from '@ui-sdk/vue/radio'
import { useId } from '../../utils/useId'
import { useInputLabeling } from '../../composables/useInputLabeling'
import { useReactiveSlots } from '../../composables/useReactiveSlots'
import InputLabel from '../InputLabeling/InputLabel.vue'
import InputDescription from '../InputLabeling/InputDescription.vue'
import InputError from '../InputLabeling/InputError.vue'
import { RadioGroupContextKey } from './types'
import type { RadioGroupProps, RadioValue } from './types'
import type { InputExposed } from '../../composables/inputTypes'

// INP-Q6: `class` and `style` stay on the layout wrapper; `name`, `aria-*`,
// `data-*` and listeners go once to the radio group itself, which carries the
// `role="radiogroup"` the assistive technology reports.
defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<RadioGroupProps>(), {
  size: 'sm',
  padded: false,
  disabled: false,
  orientation: 'vertical',
  loop: true,
})

const model = defineModel<RadioValue>()
const values = new Map<string, RadioValue>()
const select = (key: string | null) => {
  model.value = key === null ? undefined : values.get(key)
}
const slots = useReactiveSlots<typeof declaredSlots>()
const attrs = useAttrs()

// ui-sdk's RadioGroup is a generic component, so `InstanceType`
// does not apply. The ref only needs `$el`, the rendered root element.
const rootRef = ref<{ $el: HTMLElement } | null>(null)

const controlAttrs = computed(() =>
  Object.fromEntries(
    Object.entries(attrs).filter(([key]) => key !== 'class' && key !== 'style'),
  ),
)

// A radio group is one tabstop: focus goes to the selected option, or to the
// first enabled one when nothing is selected. That is where a Tab press lands,
// so a ref call and the keyboard agree (INP-Q5).
defineExpose<InputExposed>({
  /**
   * Moves focus to the checked radio, or to the first enabled radio when
   * nothing is checked.
   */
  focus: (options?: FocusOptions) => {
    const root = rootRef.value?.$el
    if (!root) return
    const target =
      root.querySelector<HTMLElement>('[role="radio"][data-checked]') ??
      root.querySelector<HTMLElement>('[role="radio"]:not([disabled])') ??
      root.querySelector<HTMLElement>('[role="radio"]')
    target?.focus(options)
  },
})

const declaredSlots = defineSlots<{
  /** The `<Radio>` options. */
  default?: () => any
  /** Overrides the rendered group heading. Receives `{ required }`. */
  label?: (props: { required: boolean }) => any
  /** Overrides the rendered group description. */
  description?: () => any
}>()

// Every option renders a hidden input under this name so the group submits with
// a surrounding form. Callers rarely care what it is, only that it is unique.
const fallbackName = useId()
const groupName = computed(() => props.name ?? `radio-group-${fallbackName}`)

const {
  labelId,
  descriptionId,
  errorMessageId,
  labelledBy,
  describedBy,
  hasError,
  errorLines,
  showDescription,
  dataAttrs,
} = useInputLabeling(props, {
  size: () => props.size,
  disabled: () => props.disabled,
  hasLabelSlot: () => Boolean(slots.label),
  hasDescriptionSlot: () => Boolean(slots.description),
})

// The group owns the layout so options never have to space themselves. Padded
// rows sit flush (the surface itself provides the separation); default rows get
// a small gap.
const rootClasses = computed(() => {
  const stacked = props.orientation === 'vertical'
  const gap = props.padded ? '' : stacked ? 'gap-y-1.5' : 'gap-x-4'
  return [
    'flex',
    stacked ? 'flex-col' : 'flex-row flex-wrap items-center',
    gap,
    props.label || slots.label ? 'mt-1.5' : '',
  ]
})

provide(RadioGroupContextKey, {
  size: computed(() => props.size),
  padded: computed(() => props.padded),
  disabled: computed(() => props.disabled),
  orientation: computed(() => props.orientation),
  values,
})
</script>
