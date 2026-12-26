import {
  computed,
  onMounted,
  shallowRef,
  toValue,
  type ComputedRef,
  type MaybeRefOrGetter,
} from 'vue'
import { usePortalTarget, type PortalTarget } from './usePortalTarget'

/**
 * The element ui-sdk renders a popup into: what `usePortalTarget` resolves, else
 * `<body>`.
 *
 * ui-sdk shows a popup in the browser's top layer, so it could stay beside its
 * trigger. It is still moved to `<body>`, because a popup left in place sends
 * its clicks through the row, card or link around the trigger, and matches the
 * parent's child selectors.
 *
 * `mounted` is false on the server and until hydration ends. An overlay that
 * starts open waits for it.
 */
export function usePopupContainer(
  override?: MaybeRefOrGetter<PortalTarget | undefined>,
): {
  container: ComputedRef<Element | undefined>
  mounted: Readonly<{ value: boolean }>
} {
  const target = usePortalTarget(override)
  const mounted = shallowRef(false)
  onMounted(() => (mounted.value = true))
  const container = computed(() => {
    if (!mounted.value) return undefined
    const value = toValue(target) ?? document.body
    return typeof value === 'string'
      ? (document.querySelector(value) ?? undefined)
      : value
  })
  return { container, mounted }
}
