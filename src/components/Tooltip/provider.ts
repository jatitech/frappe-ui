import type { InjectionKey } from 'vue'

export interface TooltipGroup {
  /** Milliseconds before the first tooltip of the group opens. */
  hoverDelay: number
  /** Whether the pointer cannot rest on an open tooltip. */
  disableHoverableContent: boolean
}

/** What a `<TooltipProvider>` sets for every tooltip inside it. */
export const tooltipGroupKey: InjectionKey<TooltipGroup> =
  Symbol('tooltip-group')
