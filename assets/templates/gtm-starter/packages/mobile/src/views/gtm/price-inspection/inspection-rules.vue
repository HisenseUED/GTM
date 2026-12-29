<template>
  <!-- 状态判定（Figma 167:67022） -->
  <section :class="$style.card">
    <h3 :class="$style.title">状态判定</h3>
    <div v-for="item in RULES" :key="item.level" :class="$style.row">
      <span :class="[$style.tag, $style[item.level]]">{{ item.label }}</span>
      <span :class="$style.rule">{{ item.rule }}</span>
    </div>
  </section>
</template>

<script setup lang="ts">
/*
 * @Description: 移动端我品价格巡检「状态判定」规则卡片：等级标签 + 判定规则
 */
import type { WarnLevel } from '@chatbi/shared/types/gtm';

interface IRule {
  level: WarnLevel; // 预警等级
  label: string; // 等级文案
  rule: string; // 判定规则
}

// 判定规则（以设计稿为准）
const RULES: IRule[] = [
  { level: 'serious', label: '严重', rule: '到手价≤月度底价×95%' },
  { level: 'urgent', label: '紧急', rule: '95%<到手价≤98%' },
  { level: 'normal', label: '一般', rule: '98%<到手价<月度底价' },
  { level: 'ok', label: '正常', rule: '到手价>月度底价' },
];
</script>

<style module lang="less">
// 卡片：白底 / 圆角 12 / 内边距 8 16 / 间距 16
.card {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 8px 16px;
  background: @gtm-white;
  border-radius: @gtm-radius-12;
}

// 标题：14px 加粗 / #1D2129
.title {
  margin: 0;
  font-size: @gtm-font-14;
  font-weight: 600;
  line-height: 22px;
  color: @gtm-text-1;
}

// 标签 + 规则：间距 8
.row {
  display: flex;
  align-items: center;
  gap: 8px;
}

// 等级标签：内边距 2 8 / 圆角 4 / 12px
.tag {
  flex-shrink: 0;
  padding: 2px 8px;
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
  color: @gtm-primary-6;
  background: @gtm-primary-6-bg;
}

.ok {
  color: @gtm-success-text;
  background: @gtm-success-bg;
}

// 规则：12px / #4E5969
.rule {
  font-size: @gtm-font-12;
  line-height: 20px;
  color: @gtm-text-2;
}
</style>
