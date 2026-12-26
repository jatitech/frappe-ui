<script setup lang="ts">
import { MenuItem, MenuSubTrigger } from '@ui-sdk/vue/menu'
import { AsChild } from '../shared/AsChild'

/**
 * One choosable row. ui-sdk keeps a disabled item in the arrow-key order; these
 * menus skip it, so a disabled row is a plain element with the same role.
 */
defineOptions({ inheritAttrs: false })

defineProps<{
  disabled?: boolean
  /** Opens a submenu instead of running an action. */
  submenu?: boolean
  /** Render the child element itself as the row. */
  asChild?: boolean
  onSelect?: (event: Event) => void
}>()
</script>

<template>
  <component
    :is="asChild ? AsChild : 'div'"
    v-if="disabled"
    v-bind="$attrs"
    role="menuitem"
    aria-disabled="true"
    :aria-haspopup="submenu ? 'menu' : undefined"
    :data-slot="submenu ? 'menu-sub-trigger' : 'menu-item'"
    data-disabled=""
  >
    <slot />
  </component>
  <MenuSubTrigger v-else-if="submenu" v-bind="$attrs">
    <template #render="{ props: part, state }">
      <div v-bind="part" :data-state="state.open ? 'open' : 'closed'">
        <slot />
      </div>
    </template>
  </MenuSubTrigger>
  <MenuItem v-else-if="asChild" v-bind="$attrs" :on-select="onSelect">
    <template #render="{ props: part }">
      <AsChild v-bind="part"><slot /></AsChild>
    </template>
  </MenuItem>
  <MenuItem v-else v-bind="$attrs" :on-select="onSelect"><slot /></MenuItem>
</template>
