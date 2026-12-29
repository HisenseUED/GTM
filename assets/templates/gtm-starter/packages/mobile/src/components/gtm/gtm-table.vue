<template>
  <div :class="$style.scroll">
    <table :class="$style.table">
      <thead>
        <tr>
          <th
            v-for="(column, index) in columns"
            :key="column.key"
            :class="[stickyFirst && index === 0 && $style.sticky]"
            :style="{ minWidth: `${column.width}px` }"
          >
            {{ column.title }}
            <van-popover v-if="column.tip" placement="bottom" trigger="click">
              <div :class="$style.tipText">{{ column.tip }}</div>
              <template #reference>
                <van-icon name="question-o" :class="$style.tipIcon" aria-label="查看定义" />
              </template>
            </van-popover>
          </th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="(row, rowIndex) in rows"
          :key="rowKey(row)"
          :class="[rowClass?.(row), clickable && $style.clickable]"
          @click="clickable && emit('row-click', row)"
        >
          <template v-for="(column, index) in columns" :key="column.key">
            <td
              v-if="(spans?.[column.key]?.[rowIndex] ?? 1) > 0"
              :rowspan="spans?.[column.key]?.[rowIndex] || 1"
              :class="[stickyFirst && index === 0 && $style.sticky]"
            >
              <slot :name="column.key" :row="row">
                {{ getCellText(row, column.key) }}
              </slot>
            </td>
          </template>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup lang="ts" generic="T extends object">
/*
 * @Description: 移动端横向滚动表格（Figma 移动端-表格）：首列可选吸附（stickyFirst，默认开启）、支持行合并、单元格插槽
 */
import type { IMobileColumn } from './types';

interface Props {
  columns: IMobileColumn[]; // 列
  rows: T[]; // 行
  rowKey: (row: T) => string; // 行 key
  rowClass?: (row: T) => string; // 行样式
  spans?: Record<string, number[]>; // 按列的 rowSpan（0 表示被合并）
  clickable?: boolean; // 行是否可点击
  stickyFirst?: boolean; // 首列是否固定（横向滚动时吸附在左侧）
}

withDefaults(defineProps<Props>(), { rowClass: undefined, spans: undefined, clickable: false, stickyFirst: true });
const emit = defineEmits<{
  (e: 'row-click', row: T): void;
}>();

/**
 * 默认单元格文本：空值显示占位
 * @param {T} row 行
 * @param {string} key 列字段
 * @returns {string} 文本
 */
function getCellText(row: T, key: string): string {
  const value = (row as Record<string, unknown>)[key];
  return value === null || value === undefined || value === '' ? '--' : String(value);
}
</script>

<style module lang="less">
.scroll {
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  border: 1px solid @gtm-border-2;
  border-radius: @gtm-radius-8;
}

.table {
  min-width: 100%;
  font-size: @gtm-font-14;
  border-collapse: separate;
  border-spacing: 0;

  // 单元格：14px / 行高 22 / 内边距 7 16（Figma 表格行高 36）
  th,
  td {
    padding: 7px 16px;
    line-height: 22px;
    text-align: left;
    white-space: nowrap;
    background: @gtm-white;
    border-bottom: 1px solid @gtm-border-2;
  }

  // 表头：灰底 fill-2 / 14px 加粗 / text-1（首列吸左时底色不透明，滚动内容不会透出）
  th {
    font-weight: 600;
    color: @gtm-text-1;
    background: @gtm-fill-2;
  }

  td {
    color: @gtm-text-1;
  }

  tbody tr:last-child td {
    border-bottom: none;
  }
}

.tipIcon {
  margin-left: 4px;
  font-size: 14px;
  vertical-align: -2px;
  color: @gtm-text-3;
}
// 气泡文案：最大宽度 240，自动换行
.tipText {
  max-width: 240px;
  padding: 8px 12px;
  font-size: @gtm-font-12;
  font-weight: 400;
  line-height: 18px;
  color: @gtm-text-1;
  white-space: normal;
}
.clickable {
  cursor: pointer;
}

.sticky {
  position: sticky;
  left: 0;
  z-index: 1;
  box-shadow: 1px 0 0 0 @gtm-border-2;
}
</style>
