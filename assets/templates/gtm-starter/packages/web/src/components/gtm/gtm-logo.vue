<template>
  <img
    :class="$style.logo"
    :src="logoUrl"
    :width="size"
    :height="size"
    alt="GTM竞价策略助手"
  />
</template>

<script setup lang="ts">
/*
 * @Description: 智能体 Logo（竞价助手位图，同时作为网页标签页图标）
 */
import logoUrl from '@/assets/gtm/logo.png';

interface Props {
  size?: number; // 尺寸
}

withDefaults(defineProps<Props>(), { size: 32 });
</script>

<style module lang="less">
.logo {
  flex-shrink: 0;
  object-fit: contain;
}
</style>
