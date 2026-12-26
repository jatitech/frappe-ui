import {
  Comment,
  Fragment,
  cloneVNode,
  defineComponent,
  type VNode,
  type VNodeArrayChildren,
} from 'vue'

/** What the caller wrote on its own element stays, as a label points at it. */
const CHILD_WINS = new Set([
  'id',
  'type',
  'data-slot',
  'data-state',
  'aria-label',
  'aria-labelledby',
])

/**
 * ui-sdk gives every trigger `type="button"`, which would turn a text field
 * used as one into a button.
 */
const isForeignType = (key: string, child: VNode) =>
  key === 'type' && child.type !== 'button'

/**
 * Renders the first element of its slot with this component's attributes on it,
 * and no element of its own. ui-sdk hands a part's props to a `#render` slot;
 * this puts them on whatever element or component the caller passed as a trigger.
 *
 * The child's listeners run before the part's, so a child can call
 * `preventDefault()` to skip the part's own handler.
 */
export const AsChild = defineComponent({
  name: 'AsChild',
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    return () => {
      const nodes = flatten(slots.default?.() ?? [])
      const index = nodes.findIndex((node) => node.type !== Comment)
      if (index === -1) return nodes
      const child = nodes[index]
      const own = child.props ?? {}
      const given = Object.fromEntries(
        Object.entries(attrs).filter(
          ([key, value]) =>
            value !== undefined &&
            !isForeignType(key, child) &&
            !(CHILD_WINS.has(key) && own[key] != null),
        ),
      )
      const description = [
        own['aria-describedby'],
        given['aria-describedby'],
      ].filter(Boolean)
      if (description.length) given['aria-describedby'] = description.join(' ')
      nodes[index] = cloneVNode(child, given, true)
      return nodes.length === 1 ? nodes[0] : nodes
    }
  },
})

function flatten(nodes: VNodeArrayChildren): VNode[] {
  return (nodes as VNode[]).flatMap((node) =>
    node.type === Fragment
      ? flatten((node.children ?? []) as VNodeArrayChildren)
      : [node],
  )
}

/**
 * The element a template ref stands for. A component whose root is a fragment
 * reports the text or comment node before its first element.
 */
export function refElement(target: unknown): HTMLElement | null {
  const node =
    target && typeof target === 'object' && '$el' in target
      ? target.$el
      : target
  if (node instanceof HTMLElement) return node
  if (node instanceof CharacterData && node.parentNode)
    return node.nextElementSibling as HTMLElement | null
  return null
}
