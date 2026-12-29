<template>
  <div :class="$style.cell">
    <div :class="$style.label">{{ label }}</div>
    <div :class="$style.body">
      <slot />
    </div>
  </div>
</template>
<script setup lang="ts">
/*
 * @Description: 移动端画廊演示单元：状态标签 + 演示内容
 */
interface Props {
  label: string; // 状态 / 变体名称
}
defineProps<Props>();
</script>
<style module lang="less">
.cell {
  min-width: 0;
}
.label {
  margin-bottom: 6px;
  font-size: 11px;
  color: @gtm-text-3;
}
// 演示区底色用 fill-1，白色卡片类组件也能看清边界
.body {
  padding: 8px;
  overflow: hidden;
  background: @gtm-fill-1;
  border-radius: @gtm-radius-8;
}
</style>
