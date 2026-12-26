---
'frappe-ui': major
---

Migrate: `[data-slot="control"]` on Slider to `[data-slot="slider"]`.

Slider: the track now comes from `@ui-sdk/vue` instead of `reka-ui`. Props, slots and events are unchanged. The root's `data-slot` is now `slider` instead of `control`, and it gains `role="group"`. The parts inside gain `data-slot="slider-control"`, `slider-track`, `slider-indicator`, `slider-thumb` and `slider-thumb-input`. `role="slider"` is now a visually hidden `<input type="range">` inside each thumb instead of the thumb itself, so it has `min` and `max` instead of `aria-valuemin` and `aria-valuemax`, and always has an `aria-valuetext`. Update any selector that matches `[data-slot="control"]` on Slider, or that styles or clicks `[role="slider"]`; use `[data-slot="slider-thumb"]` for the visible thumb. In a range, a thumb now stops at its neighbour instead of crossing it, and `Home` and `End` move the focused thumb as far as its neighbour allows. `value-commit` now fires when a key is released, once for a held key, instead of on every key press. An arrow key on a value between steps now moves to the next step.

A drag can now land one step further than before for the same pointer distance.
