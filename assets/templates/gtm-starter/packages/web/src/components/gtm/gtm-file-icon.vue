<template>
  <!-- 文件图标：浅灰圆角方块 + 深灰描边文档图标（与移动端文件库一致） -->
  <span :class="$style.box" :style="{ width: `${size}px`, height: `${size}px` }" aria-hidden="true">
    <svg
      :width="Math.round(size * 0.5)"
      :height="Math.round(size * 0.5)"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
      <path d="M14 2v4a2 2 0 0 0 2 2h4" />
      <path d="M10 9H8" />
      <path d="M16 13H8" />
      <path d="M16 17H8" />
    </svg>
  </span>
</template>
<script setup lang="ts">
/*
 * @Description: 文件图标（文件库列表）：灰底方块 + 文档图标
 */
interface Props {
  name?: string; // 文件名（预留）
  size?: number; // 方块尺寸（px）
}
withDefaults(defineProps<Props>(), { name: '', size: 40 });
</script>
<style module lang="less">
.box {
  display: inline-flex;
  flex-shrink: 0;
  justify-content: center;
  align-items: center;
  color: @gtm-text-2;
  background: @gtm-fill-2;
  border-radius: @gtm-radius-8;
}
</style>
