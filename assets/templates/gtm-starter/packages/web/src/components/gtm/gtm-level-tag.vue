<template>
  <span v-if="level" :class="[$style.tag, $style[level]]">
    {{ WARN_LEVEL_MAP[level].label }}<template v-if="count !== undefined"> {{ count }}</template>
  </span>
  <span v-else :class="$style.empty">{{ emptyText }}</span>
</template>

<script setup lang="ts">
/*
 * @Description: 预警等级标签（Figma tag 中号）：严重（红）/ 紧急（橙）/ 一般（主色）/ 正常（绿），可选在文案后显示数量
 */
import { WARN_LEVEL_MAP } from '@chatbi/shared/constants/gtm';
import type { WarnLevel } from '@chatbi/shared/types/gtm';

interface Props {
  level: WarnLevel | null; // 预警等级
  count?: number; // 数量（传入时显示为「严重 8」）
  emptyText?: string; // 无等级时文案
}

withDefaults(defineProps<Props>(), { count: undefined, emptyText: '--' });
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

// 严重：danger-1 底 / danger-6 字
.serious {
  color: @gtm-danger;
  background: @gtm-danger-bg;
}

// 紧急：warning-1 底 / warning-6 字
.urgent {
  color: @gtm-warning;
  background: @gtm-warning-bg;
}

// 一般：primary-1 底 #E8FFFB / primary-6 字 #00AAA6
.normal {
  color: @gtm-primary;
  background: @gtm-primary-1;
}

.ok {
  color: @gtm-success-text;
  background: @gtm-success-bg;
}

.empty {
  color: @gtm-text-3;
}
</style>
