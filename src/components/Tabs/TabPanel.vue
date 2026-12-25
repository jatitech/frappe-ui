<script setup lang="ts">
import { computed, inject } from 'vue'
import { TabsPanel } from '@ui-sdk/vue/tabs'
import { tabsRootKey } from './context'
import type { TabPanelProps } from './types'

const props = defineProps<TabPanelProps>()

const root = inject(tabsRootKey, null)
const state = computed(() =>
  root?.selected.value === props.value ? 'active' : 'inactive',
)

defineSlots<{
  default?: () => any
}>()
</script>

<template>
  <!-- Mounts when its value is selected, unmounts otherwise (ui-sdk default). -->
  <TabsPanel :value="String(props.value)" :data-state="state">
    <template #render="{ props: panelProps }">
      <div v-bind="panelProps" data-slot="tab-panel">
        <slot />
      </div>
    </template>
  </TabsPanel>
</template>
