<template>
  <!-- 预警等级 -->
  <span v-if="kind === 'level'" :class="[$style.tag, level ? $style[level] : $style.empty]">{{
    level ? WARN_LEVEL_MAP[level].label : emptyText
  }}</span>
  <!-- 处理状态 -->
  <span v-else-if="status" :class="[$style.status, $style[`s-${status}`]]">{{
    PROCESS_STATUS_MAP[status].label
  }}</span>
  <span v-else :class="$style.emptyText">--</span>
</template>

<script setup lang="ts">
/*
 * @Description: 预警等级标签 / 处理状态标签（移动端）
 */
import { PROCESS_STATUS_MAP, WARN_LEVEL_MAP } from '@chatbi/shared/constants/gtm';
import type { ProcessStatus, WarnLevel } from '@chatbi/shared/types/gtm';

interface Props {
  kind: 'level' | 'status'; // 标签类型
  level?: WarnLevel | null; // 预警等级
  status?: ProcessStatus | null; // 处理状态
  emptyText?: string; // 无等级时文案
}

withDefaults(defineProps<Props>(), { level: null, status: null, emptyText: '--' });
</script>

<style module lang="less">
.tag {
  display: inline-flex;
  padding: 0 6px;
  font-size: @gtm-font-12;
  line-height: 20px;
  white-space: nowrap;
  border-radius: @gtm-radius-4;
}

.serious {
  color: @gtm-danger;
  background: @gtm-danger-bg;
}

.urgent {
  color: @gtm-warning;
  background: @gtm-warning-bg;
}

.normal {
  color: @gtm-primary;
  background: @gtm-primary-1;
}

.ok {
  color: @gtm-success-text;
  background: @gtm-success-bg;
}

.empty,
.emptyText {
  color: @gtm-text-3;
}

// 处理状态：与等级标签同形的色块标签
.status {
  display: inline-flex;
  padding: 0 6px;
  font-size: @gtm-font-12;
  line-height: 20px;
  white-space: nowrap;
  border-radius: @gtm-radius-4;
}

.s-pending {
  color: @gtm-warning;
  background: @gtm-warning-bg;
}

.s-processing {
  color: @gtm-link;
  background: @gtm-link-bg;
}

.s-processed {
  color: @gtm-success-text;
  background: @gtm-success-bg;
}

.s-ignored {
  color: @gtm-text-1;
  background: @gtm-fill-2;
}
</style>
