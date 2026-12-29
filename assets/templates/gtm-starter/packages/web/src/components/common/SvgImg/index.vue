<template>
  <svg
    :class="$style.chatbiSvgIcon"
    :style="getStyle"
    :width="svgWidth"
    :height="svgHeight"
    :aria-hidden="!ariaLabel"
    :aria-label="ariaLabel"
    :role="ariaLabel ? 'img' : undefined"
  >
    <use :xlink:href="iconName" />
  </svg>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  name: {
    type: String,
    required: true,
  },
  color: {
    type: String,
    default: '',
  },
  width: {
    type: [String, Number],
  },
  height: {
    type: [String, Number],
  },
  size: {
    type: [String, Number],
  },
  /** 可访问性标签，提供后移除 aria-hidden，使图标对屏幕阅读器可见 */
  ariaLabel: {
    type: String,
    default: '',
  },
});

const iconName = computed(() => `#icon-${props.name}`);

// Firefox 需要在 SVG 元素上直接设置 width/height 属性，仅靠 CSS style 不生效
const svgWidth = computed(() => {
  const val = props.size ?? props.width;
  if (val == null) return undefined;
  return typeof val === 'number' ? `${val}px` : val;
});
const svgHeight = computed(() => {
  const val = props.size ?? props.height;
  if (val == null) return undefined;
  return typeof val === 'number' ? `${val}px` : val;
});

const getStyle = computed(() => {
  const style = {};
  if (props.width) {
    style.width = typeof props.width === 'number' ? `${props.width}px` : props.width;
  }
  if (props.height) {
    style.height = typeof props.height === 'number' ? `${props.height}px` : props.height;
  }
  if (props.size) {
    style.width = typeof props.size === 'number' ? `${props.size}px` : props.size;
    style.height = style.width;
  }
  if (props.color) {
    style.fill = props.color;
  }
  return style;
});
</script>

<style module>
.chatbiSvgIcon {
  display: inline-block;
  overflow: hidden;
  fill: currentColor;
  cursor: pointer;
}
</style>
