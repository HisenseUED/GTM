<template>
  <div :class="$style['dataref-loading']">
    <div :class="$style['dataref-loading-header']">
      <span :class="$style['dataref-loading-title']">{{ title || '图表加载中' }}</span>
    </div>
    <n-skeleton :height="SKELETON_HEIGHT" />
  </div>
</template>

<script lang="ts" setup>
import { NSkeleton } from 'naive-ui';

/**
 * 骨架高度对齐 setChartHeight 对 bar/line 的取值（320px，最常见的图表类型）。
 * 懒挂载下该组件同时充当未进入视口时的占位，高度贴近真实图表可减少数据到达后的跳变。
 */
const SKELETON_HEIGHT = '320px';

defineProps({
  title: { type: String, default: '图表加载中' },
});
</script>

<style module lang="less">
.dataref-loading {
  border-radius: @radius-m;
  padding: @space-m;
}

.dataref-loading-header {
  margin-bottom: @space-12;
}

.dataref-loading-title {
  .text-font(18px, @black, normal, 500);
}
</style>
