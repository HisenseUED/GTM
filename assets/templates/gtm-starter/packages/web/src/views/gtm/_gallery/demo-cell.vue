<template>
  <div :class="$style.cell" :style="width ? { width: `${width}px` } : undefined">
    <div :class="$style.label">{{ label }}</div>
    <slot />
  </div>
</template>
<script setup lang="ts">
/*
 * @Description: 画廊演示单元：状态标签 + 演示内容
 */
interface Props {
  label: string; // 状态 / 变体名称
  width?: number; // 宽度（px），不传则自适应
}
defineProps<Props>();
</script>
<style module lang="less">
.cell {
  min-width: 0;
}
.label {
  margin-bottom: 8px;
  font-size: @gtm-font-12;
  color: @gtm-text-3;
}
</style>
