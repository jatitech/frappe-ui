import { defineComponent, h, type InputHTMLAttributes } from 'vue'
import { slider } from '@ui-sdk/core/slider'
import { usePart } from '@ui-sdk/vue/primitive'

const part = (index: number) => ({ index, id: String(index) })

const SliderThumbInput = defineComponent(
  (props: { index: number } & InputHTMLAttributes) =>
    usePart(slider, 'thumb-input', () => part(props.index), undefined, 'input'),
  { name: 'SliderThumbInput', inheritAttrs: false, props: ['index'] },
)

/**
 * ui-sdk's own `SliderThumb` sends only `aria-label`, `aria-labelledby` and
 * `aria-describedby` to the range input that carries `role="slider"`. This one
 * sends everything in `input` there, so error and disabled state reach it too.
 */
export const SliderThumb = defineComponent(
  (props: { index: number; input: Record<string, unknown> }) =>
    usePart(slider, 'thumb', () => part(props.index), undefined, {
      tag: 'div',
      children: () =>
        h(SliderThumbInput, { index: props.index, ...props.input }),
    }),
  { name: 'SliderThumb', inheritAttrs: false, props: ['index', 'input'] },
)
