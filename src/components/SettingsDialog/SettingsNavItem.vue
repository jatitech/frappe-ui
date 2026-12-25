<template>
  <!--
    role="tab". Selected state comes from ui-sdk (data-selected) so the
    consumer only supplies `:value` — no `active` prop to keep in sync. The gray
    keyboard focus ring is applied globally via :focus-visible.
  -->
  <TabsTab
    :value="String(value)"
    class="flex h-7 w-full items-center gap-2 rounded-4 px-2 text-start text-base text-ink-gray-7 data-[selected]:bg-surface-elevation-3 data-[selected]:shadow-sm [&:not([data-selected])]:hover:bg-surface-gray-2"
  >
    <slot name="prefix" />
    <span class="min-w-0 flex-1 truncate"><slot /></span>
    <slot name="suffix" />
  </TabsTab>
</template>

<script setup lang="ts">
import { inject, watchEffect } from 'vue'
import { TabsTab } from '@ui-sdk/vue/tabs'
import { settingsTabsKey } from './context'

const props = defineProps<{
  /** Unique tab id — must match the SettingsPanel `value` it controls. */
  value: string | number
}>()

const tabs = inject(settingsTabsKey, null)
watchEffect(() => tabs?.values.set(String(props.value), props.value))

defineSlots<{
  /** Item label. */
  default?: () => any
  /** Leading icon or avatar. */
  prefix?: () => any
  /** Trailing badge / count. */
  suffix?: () => any
}>()
</script>
