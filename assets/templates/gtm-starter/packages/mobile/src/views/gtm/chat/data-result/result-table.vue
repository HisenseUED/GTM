<template>
  <div ref="rootRef" :class="$style.wrap">
    <table :class="$style.table" :style="{ width: `${tableWidth}px` }">
      <colgroup>
        <col v-for="col in data.columns" :key="col.key" :style="{ width: `${colWidths[col.key]}px` }" />
      </colgroup>
      <thead>
        <tr>
          <th
            v-for="(col, index) in data.columns"
            :key="col.key"
            :class="[col.role === 'metric' && $style.num, index === 0 && $style.sticky]"
          >
            <span :class="$style.cell">{{ col.label }}</span>
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(row, rowIndex) in rows" :key="rowIndex">
          <td
            v-for="(col, index) in data.columns"
            :key="col.key"
            :class="[col.role === 'metric' && $style.num, index === 0 && $style.sticky]"
          >
            <span :class="$style.cell">{{ cellText(col, row[col.key]) }}</span>
          </td>
        </tr>
        <tr v-if="!rows.length">
          <td :colspan="data.columns.length" :class="$style.empty">暂无数据</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
<script setup lang="ts">
/*
 * @Description: 移动端对话内结果表格（对应 PC 的 ResultTable）：
 *   列宽遵循 UI 验收报告 V2.0 #37（computeColumnWidths，紧凑模式：文本最小 80 / 数值最小 72）：
 *   各列宽之和小于容器宽 → 撑满；否则横向滚动，首列吸左；表头单行不换行，数值列右对齐、等宽数字
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { computeColumnWidths, measureTextWidth } from '@chatbi/shared/utils/gtm-data/column-width';
import { formatCellValue } from '@chatbi/shared/utils/gtm-data/format-metric';
import type { DataRow, IDataColumn, IDataResult } from '@chatbi/shared/types/gtm-data';
interface Props {
  data: IDataResult; // 数据结果
  rows: DataRow[]; // 当前页行数据（分页由父组件控制）
}
const props = defineProps<Props>();
const symbol = computed(() => props.data.currencySymbol ?? '¥');
/**
 * 单元格文本
 * @param {IDataColumn} col 列
 * @param {string | number} raw 原值
 * @returns {string} 文本
 */
function cellText(col: IDataColumn, raw: string | number): string {
  return formatCellValue(col, raw, symbol.value);
}
const rootRef = ref<HTMLElement | null>(null);
const containerWidth = ref(0);
let ro: ResizeObserver | null = null;
onMounted(() => {
  if (!rootRef.value) {
    return;
  }
  containerWidth.value = rootRef.value.clientWidth;
  ro = new ResizeObserver((entries) => {
    containerWidth.value = Math.floor(entries[0].contentRect.width);
  });
  ro.observe(rootRef.value);
});
onBeforeUnmount(() => ro?.disconnect());
const colWidths = computed<Record<string, number>>(() =>
  computeColumnWidths({
    columns: props.data.columns,
    rows: props.data.rows,
    containerWidth: containerWidth.value,
    compact: true,
    cellText,
    textWidth: measureTextWidth,
  }),
);
const tableWidth = computed(() => Object.values(colWidths.value).reduce((a, b) => a + b, 0));
</script>
<style module lang="less">
.wrap {
  overflow-x: auto;
  background: @gtm-white;
  border: 1px solid @gtm-border-2;
  border-radius: @gtm-radius-8;
  -webkit-overflow-scrolling: touch;
}
.table {
  min-width: 100%;
  font-size: @gtm-font-14;
  color: @gtm-text-1;
  table-layout: fixed;
  border-collapse: collapse;
  th,
  td {
    height: 40px;
    padding: 0 12px;
    text-align: left;
    white-space: nowrap;
    background: @gtm-white;
    border-bottom: 1px solid @gtm-border-2;
  }
  // 表头：灰底 fill-2（与明细表格一致）
  th {
    font-weight: 600;
    background: @gtm-fill-2;
  }
  tbody tr:last-child td {
    border-bottom: none;
  }
}
// 单元格内容：超出列宽用 … 省略
.cell {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.num {
  font-variant-numeric: tabular-nums;
  text-align: right !important;
}
// 首列吸左：横滑时维度列始终可见，与滚动区之间加阴影
.sticky {
  position: sticky;
  left: 0;
  z-index: 1;
  box-shadow: 1px 0 0 0 @gtm-border-2;
}
.empty {
  color: @gtm-text-3;
  text-align: center !important;
}
</style>

