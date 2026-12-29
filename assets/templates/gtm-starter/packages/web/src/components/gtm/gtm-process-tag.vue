<template>
  <span v-if="status" :class="[$style.tag, $style[status]]">{{ PROCESS_STATUS_MAP[status].label }}</span>
  <span v-else :class="$style.empty">--</span>
</template>

<script setup lang="ts">
/*
 * @Description: 处理状态标签（Figma tag 中号）：待处理（橙）/ 处理中（蓝）/ 已处理（绿）/ 已忽略（灰）
 */
import { PROCESS_STATUS_MAP } from '@chatbi/shared/constants/gtm';
import type { ProcessStatus } from '@chatbi/shared/types/gtm';

interface Props {
  status: ProcessStatus | null; // 处理状态
}

defineProps<Props>();
</script>

<style module lang="less">
// Figma tag 中号：内边距 2 8 / 12px 行高 20 / 圆角 4
.tag {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  font-size: @gtm-font-12;
  line-height: 20px;
  white-space: nowrap;
  border-radius: @gtm-radius-4;
}

// 待处理：warning-1 底 / warning-6 字
.pending {
  color: @gtm-warning;
  background: @gtm-warning-bg;
}

// 处理中：info-1 底 #E8F3FF / info-6 字 #165DFF
.processing {
  color: @gtm-link;
  background: @gtm-link-bg;
}

// 已处理：绿色浅底 / 绿色字
.processed {
  color: @gtm-success-text;
  background: @gtm-success-bg;
}

// 已忽略：灰底 / 深色字
.ignored {
  color: @gtm-text-1;
  background: @gtm-fill-2;
}

.empty {
  color: @gtm-text-3;
}
</style>
