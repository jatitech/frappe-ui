<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  Accordion as AccordionRoot,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from '@ui-sdk/vue/accordion'
import type {
  AccordionItem as AccordionItemType,
  AccordionProps,
} from './types'

const props = withDefaults(defineProps<AccordionProps>(), {
  type: 'single',
  collapsible: true,
  disabled: false,
  headingTag: 'h3',
})

const model = defineModel<string | string[]>()

// Open until the first change. Writing it to the model would emit on mount.
const initial = ref(props.defaultValue)

/** The open values as the list ui-sdk works with. */
const openValues = computed<string[]>(() => {
  const value = model.value ?? initial.value
  if (Array.isArray(value)) return value
  return value ? [value] : []
})

function setOpenValues(values: string[]) {
  initial.value = undefined
  model.value = props.type === 'multiple' ? values : values[0]
}

const isOpen = (item: AccordionItemType) =>
  openValues.value.includes(item.value)

// A panel keeps its content until its close animation has finished.
const closing = ref(new Set<string>())

function onItemOpenChange(value: string, open: boolean) {
  if (open) closing.value.delete(value)
  else closing.value.add(value)
}

defineSlots<{
  /** Custom renderer for an item's trigger label. Receives `{ item, index }`. */
  'item-label'?: (props: { item: AccordionItemType; index: number }) => any

  /**
   * Trailing, non-interactive header content (e.g. a `Badge` or count) shown
   * before the chevron. Receives `{ item, index }`.
   */
  'item-suffix'?: (props: { item: AccordionItemType; index: number }) => any

  /** Custom renderer for an item's panel. Receives `{ item, index }`. */
  'item-content'?: (props: { item: AccordionItemType; index: number }) => any
}>()
</script>

<template>
  <AccordionRoot
    :value="openValues"
    :multiple="props.type === 'multiple'"
    :collapsible="props.collapsible"
    :disabled="props.disabled"
    keep-mounted
    class="w-full divide-y divide-outline-gray-1"
    @value-change="setOpenValues"
  >
    <template #render="{ props: part }">
      <component :is="props.as ?? 'div'" v-bind="part">
        <AccordionItem
          v-for="(item, index) in props.items"
          :key="item.value"
          :value="item.value"
          :disabled="item.disabled"
          @open-change="onItemOpenChange(item.value, $event)"
          @open-change-complete="$event || closing.delete(item.value)"
        >
          <AccordionHeader class="m-0 flex">
            <template #render="{ props: header }">
              <component :is="props.headingTag" v-bind="header">
                <AccordionTrigger
                  class="group flex flex-1 select-none items-center gap-2 rounded-4 px-2 py-3 text-start text-base font-medium text-ink-gray-8 outline-none transition-colors duration-150 hover:text-ink-gray-9 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-outline-gray-3 disabled:cursor-not-allowed disabled:text-ink-gray-4 disabled:hover:text-ink-gray-4"
                  :data-state="isOpen(item) ? 'open' : 'closed'"
                >
                  <template #render="{ props: trigger }">
                    <button
                      v-bind="trigger"
                      :disabled="props.disabled || item.disabled"
                    >
                      <span class="flex min-w-0 flex-1 items-center gap-2">
                        <span
                          v-if="
                            item.icon &&
                            typeof item.icon === 'string' &&
                            item.icon.startsWith('lucide-')
                          "
                          class="size-4 shrink-0 text-ink-gray-6"
                          :class="item.icon"
                          aria-hidden="true"
                        />
                        <component
                          v-else-if="item.icon"
                          :is="item.icon"
                          class="size-4 shrink-0 text-ink-gray-6"
                        />
                        <span class="truncate">
                          <slot name="item-label" v-bind="{ item, index }">
                            {{ item.title }}
                          </slot>
                        </span>
                      </span>

                      <slot name="item-suffix" v-bind="{ item, index }" />

                      <span
                        class="lucide-chevron-down size-4 shrink-0 text-ink-gray-5 transition-[transform,color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:text-ink-gray-8 group-data-[state=open]:rotate-180 group-disabled:text-ink-gray-4 motion-reduce:transition-none"
                        aria-hidden="true"
                      />
                    </button>
                  </template>
                </AccordionTrigger>
              </component>
            </template>
          </AccordionHeader>

          <AccordionPanel
            class="accordion-content"
            :data-state="isOpen(item) ? 'open' : 'closed'"
          >
            <div
              v-if="isOpen(item) || closing.has(item.value)"
              class="px-2 pb-3 text-p-base text-ink-gray-6"
            >
              <slot name="item-content" v-bind="{ item, index }">
                {{ item.content }}
              </slot>
            </div>
          </AccordionPanel>
        </AccordionItem>
      </component>
    </template>
  </AccordionRoot>
</template>

<style scoped>
/*
 * ui-sdk measures the panel's natural height into `--accordion-panel-height`,
 * so we animate height to an exact pixel target — no JS, no magic numbers. A
 * strong custom ease-out (Emil Kowalski) kept at 200ms makes it feel fast and
 * settled; a paired opacity fade keeps the reveal from popping.
 */
.accordion-content {
  overflow: hidden;
  height: var(--accordion-panel-height);
  transition:
    height 200ms cubic-bezier(0.23, 1, 0.32, 1),
    opacity 200ms cubic-bezier(0.23, 1, 0.32, 1);
}

.accordion-content[data-starting-style],
.accordion-content[data-ending-style] {
  height: 0;
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .accordion-content {
    transition-duration: 1ms;
  }
}
</style>
