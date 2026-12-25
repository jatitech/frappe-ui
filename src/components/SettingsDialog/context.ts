import type { InjectionKey, Ref } from 'vue'

/**
 * Internal wiring between SettingsDialog and its parts. A SettingsPanel can
 * render without it, in tabs of its own.
 */
export interface SettingsTabsContext {
  /** The value behind each key, since ui-sdk takes string values only. */
  values: Map<string, string | number>
  /** Whether a hidden panel keeps its content. */
  keepMounted: Ref<boolean>
}

export const settingsTabsKey: InjectionKey<SettingsTabsContext> =
  Symbol('settingsTabs')

/**
 * Internal wiring between the parts of one SettingsPanel. Not public API — a
 * SettingsBody reports that it has scrolled, and the SettingsHeader above it
 * shows its divider.
 */
export const settingsPanelScrolledKey: InjectionKey<Ref<boolean>> = Symbol(
  'settingsPanelScrolled',
)
