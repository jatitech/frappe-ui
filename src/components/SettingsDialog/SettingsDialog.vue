<template>
  <Dialog v-model:open="open" :size="size" bare>
    <!--
      Tabs wires the sidebar (TabsList) to the panels (TabsPanel): roving
      arrow-key focus, aria-selected/aria-controls, and one visible panel at a
      time — all from ui-sdk. `manual` activation moves focus on arrow keys
      without selecting until Enter/Space, so a route-driven consumer doesn't
      navigate on every keypress.
    -->
    <Tabs
      :value="activeTab === undefined ? null : String(activeTab)"
      orientation="vertical"
      activation="manual"
      class="flex h-[100dvh] min-h-0 w-screen flex-col overflow-hidden sm:h-[min(860px,calc(100vh-8rem))] sm:min-h-[560px] sm:w-auto sm:flex-row"
      @update:value="select"
    >
      <Dialog.Title as-child>
        <h1 class="sr-only"><slot name="title">Settings</slot></h1>
      </Dialog.Title>
      <Dialog.Description as-child>
        <p class="sr-only">
          <slot name="description"
            >Manage your settings across the tabs in this dialog.</slot
          >
        </p>
      </Dialog.Description>
      <slot />
    </Tabs>
  </Dialog>
</template>

<script setup lang="ts">
import { computed, provide } from 'vue'
import { Tabs } from '@ui-sdk/vue/tabs'
import { Dialog } from '../Dialog'
import { settingsTabsKey } from './context'
import type { SettingsDialogProps } from './types'
import { useKeyboardShortcut } from '../../composables/useKeyboardShortcut'

const props = withDefaults(defineProps<SettingsDialogProps>(), {
  size: '4xl',
  keyboardShortcut: 'Mod+Shift+,',
  unmountOnHide: true,
})

/** Controls whether the dialog is open. */
const open = defineModel<boolean>('open', { default: false })

/**
 * The selected tab — pairs with SettingsNavItem `:value` and SettingsPanel
 * `:value`. Optional: leave unbound to let the dialog manage selection internally,
 * or bind `v-model:tab` to drive it (e.g. from the route).
 */
const activeTab = defineModel<string | number | undefined>('tab')

const values = new Map<string, string | number>()

function select(key: string | null) {
  if (key !== null) activeTab.value = values.get(key)
}

provide(settingsTabsKey, {
  values,
  keepMounted: computed(() => !props.unmountOnHide),
})

defineSlots<{
  /** Accessible dialog title (visually hidden). Defaults to "Settings". */
  title?: () => any
  /** Accessible dialog description (visually hidden, for aria-describedby). */
  description?: () => any
  /** Sidebar + content panes (compose SettingsSidebar and SettingsContent). */
  default?: () => any
}>()

useKeyboardShortcut({
  combo: computed(() =>
    props.keyboardShortcut === false || props.keyboardShortcut === 'Mod+Shift+,'
      ? 'Mod+Shift+Comma'
      : props.keyboardShortcut,
  ),
  description: 'Toggle settings',
  enabled: computed(() => props.keyboardShortcut !== false),
  allowInInput: true,
  allowInDialog: true,
  handler: () => (open.value = !open.value),
})
</script>
