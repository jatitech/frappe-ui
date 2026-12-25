<template>
  <div class="popup-arrow">
    <svg
      :width="width"
      :height="height"
      viewBox="0 0 30 10"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <polygon points="0,0 30,0 15,10" />
    </svg>
  </div>
</template>

<script setup lang="ts">
/**
 * The arrow a ui-sdk `*Arrow` part renders. ui-sdk places it along the popup's
 * edge and sets `data-side`; this turns it to point at the trigger.
 */
withDefaults(defineProps<{ width?: number; height?: number }>(), {
  width: 10,
  height: 5,
})
</script>

<style>
.popup-arrow {
  position: absolute;
  line-height: 0;
}
.popup-arrow > svg {
  display: block;
}
.popup-arrow[data-side='top'] {
  top: 100%;
}
.popup-arrow[data-side='bottom'] {
  bottom: 100%;
  transform: rotate(180deg);
}
.popup-arrow[data-side='left'] {
  left: 100%;
  transform-origin: 0 50%;
  transform: rotate(-90deg) translate(-50%, 50%);
}
.popup-arrow[data-side='right'] {
  right: 100%;
  transform-origin: 100% 50%;
  transform: rotate(90deg) translate(50%, 50%);
}
</style>
