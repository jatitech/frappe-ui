<template>
  <!--
    One tab's content column (role="tabpanel"). Compose a SettingsHeader (fixed)
    and a SettingsBody (scrolls) inside so the header stays pinned while the body
    scrolls — search inputs, filters, and table column-headers stay visible.

    `[&:not([data-selected])]:hidden` is required: ui-sdk hides kept panels via
    the `hidden` attribute, but our `flex` utility has equal specificity and would
    otherwise win and reveal them.
  -->
  <TabsPanel
    :value="String(value)"
    :keep-mounted="tabs?.keepMounted.value"
    class="flex min-h-0 flex-1 flex-col focus-visible:outline-none [&:not([data-selected])]:hidden"
  >
    <slot />
  </TabsPanel>
</template>

<script setup lang="ts">
import { inject, provide, ref } from 'vue'
import { TabsPanel } from '@ui-sdk/vue/tabs'
import { settingsPanelScrolledKey, settingsTabsKey } from './context'

defineProps<{
  /** Unique tab id — must match the SettingsNavItem `value` that controls it. */
  value: string | number
}>()

const tabs = inject(settingsTabsKey, null)

provide(settingsPanelScrolledKey, ref(false))
</script>
