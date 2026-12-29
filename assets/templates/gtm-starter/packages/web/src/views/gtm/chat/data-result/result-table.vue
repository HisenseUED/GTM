<template>
  <div ref="rootRef" :class="[$style.wrap, 'gtm-ads']">
    <table :class="[$style.table, quotable && $style.quotable]" :style="{ width: `${tableWidth + (quotable ? QUOTE_COL : 0)}px` }">
      <colgroup>
        <col v-if="quotable" :style="{ width: `${QUOTE_COL}px` }" />
        <col v-for="col in data.columns" :key="col.key" :style="{ width: `${colWidths[col.key]}px` }" />
      </colgroup>
      <thead>
        <tr>
          <th v-if="quotable" :class="$style.handleTh" />
          <th v-for="col in data.columns" :key="col.key" :class="[col.role === 'metric' && $style.num]">
            <span :class="[$style.th, col.role === 'metric' && $style.thNum]">
              <n-tooltip :disabled="!headTruncated[col.key]" placement="top">
                <template #trigger>
                  <span data-no-ellipsis-tip :class="$style.label" @mouseenter="checkHead(col.key, $event)">{{ col.label }}</span>
                </template>
                {{ col.label }}
              </n-tooltip>
              <n-tooltip v-if="col.define" placement="top">
                <template #trigger>
                  <icon-question-circle :size="13" :class="$style.q" />
                </template>
                {{ col.define }}
              </n-tooltip>
            </span>
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(row, index) in rows" :key="index" :class="[selection?.type === 'row' && selection.row === index + offset && $style.selRow]">
          <!-- 行手柄：悬浮该行出现勾选框，勾选 = 引用整行 -->
          <td v-if="quotable" :class="$style.handleTd">
            <button type="button" :class="[$style.handle, isRowSelected(index) && $style.handleOn]" aria-label="选中整行" title="选中整行" @click.stop="onRowHandle(index, $event)">
              <n-checkbox :checked="isRowSelected(index)" tabindex="-1" :class="$style.check" />
            </button>
          </td>
          <td
            v-for="col in data.columns"
            :key="col.key"
            :class="[col.role === 'metric' && $style.num, isCellSelected(index, col.key) && $style.selCell]"
            @click="onCellClick(index, col.key, $event)"
          >
            <span :class="$style.cell" :title="cellText(col, row[col.key])">{{ cellText(col, row[col.key]) }}</span>
          </td>
        </tr>
        <tr v-if="!rows.length">
          <td :colspan="data.columns.length + (quotable ? 1 : 0)" :class="$style.empty">暂无数据</td>
        </tr>
      </tbody>
    </table>
    <!-- 选中后的操作条：引用 / 有用 / 没用（fixed 定位，挂到 body，避免被表格横向滚动裁切） -->
    <teleport to="body">
      <div v-if="quotable && selection && barPos" ref="barRef" class="gtm-table-bar" :style="{ top: `${barPos.top}px`, left: `${barPos.left}px` }" role="toolbar" :aria-label="selLabel">
        <span class="gtm-table-bar__label">{{ selLabel }}</span>
        <button type="button" class="gtm-table-bar__btn" @click="doQuote"><icon-quote :size="14" />引用</button>
        <span class="gtm-table-bar__sep" aria-hidden="true" />
        <button type="button" :class="['gtm-table-bar__icon', currentRating === 'like' && 'gtm-table-bar__icon--like']" aria-label="有用" title="有用" @click="doRate('like')">
          <icon-thumb-up-fill v-if="currentRating === 'like'" :size="15" />
          <icon-thumb-up v-else :size="15" />
        </button>
        <button type="button" :class="['gtm-table-bar__icon', currentRating === 'dislike' && 'gtm-table-bar__icon--dislike']" aria-label="没用" title="没用" @click="doRate('dislike')">
          <icon-thumb-down-fill v-if="currentRating === 'dislike'" :size="15" />
          <icon-thumb-down v-else :size="15" />
        </button>
      </div>
    </teleport>
  </div>
</template>
<script setup lang="ts">
/*
 * @Description: 对话内结果表格（同步自 Hilnsight ResultTable）：指标按货币 / 缩写 / 百分比格式化，
 *   列宽 = max(内容宽, 表头宽) 限定在 [最小, 最大]，不足容器宽则按权重撑满，超出则横向滚动；数值列右对齐、等宽数字
 */
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import { NCheckbox, NTooltip } from 'naive-ui';
import {
  IconQuestionCircle,
  IconQuote,
  IconThumbDown,
  IconThumbDownFill,
  IconThumbUp,
  IconThumbUpFill,
} from '@arco-design/web-vue/es/icon';
import { computeColumnWidths, measureTextWidth } from '@chatbi/shared/utils/gtm-data/column-width';
import { formatCellValue } from '@chatbi/shared/utils/gtm-data/format-metric';
import type { DataRow, IDataColumn, IDataResult } from '@chatbi/shared/types/gtm-data';
import { selectionQuoteText, tableQuoteText } from '@chatbi/shared/utils/gtm-data/table-quote';
import type { ITableFeedback, TableSelection } from '@chatbi/shared/utils/gtm-data/table-quote';
interface Props {
  data: IDataResult; // 数据结果
  rows: DataRow[]; // 当前页行数据（分页由父组件控制）
  quotable?: boolean; // 可引用 / 反馈：点单元格选中单元格，点行首勾选框选中整行
  rowOffset?: number; // 当前页首行在全部结果中的序号偏移
  totalRows?: number; // 整表引用时的总行数（搜索 / 筛选后）
}
const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'quote', text: string): void;
  (e: 'feedback', payload: ITableFeedback): void;
}>();
// 行手柄列宽
const QUOTE_COL = 36;
const offset = computed(() => props.rowOffset ?? 0);
// 当前选中对象 + 操作条位置
const selection = ref<TableSelection | null>(null);
const barPos = ref<{ top: number; left: number } | null>(null);
const barRef = ref<HTMLElement | null>(null);
// 已给出的局部评价：单元格 `${行号}:${列key}`、整行 `r${行号}`、整表 `table`
const ratings = reactive<Record<string, 'like' | 'dislike'>>({});
const TABLE_KEY = 'table';
/**
 * 选中对象的评价 key
 * @param {TableSelection} sel 选中对象
 * @returns {string} key
 */
function selKey(sel: TableSelection): string {
  return sel.type === 'cell' ? `${sel.row}:${sel.key}` : `r${sel.row}`;
}
/**
 * 选中对象的文字描述（引用文案与反馈对象共用）
 * @param {TableSelection} sel 选中对象
 * @returns {string} 描述
 */
function selText(sel: TableSelection): string {
  const row = props.rows[sel.row - offset.value];
  return row ? selectionQuoteText(props.data, row, sel) : '';
}
const isRowSelected = (index: number): boolean => selection.value?.type === 'row' && selection.value.row === index + offset.value;
const isCellSelected = (index: number, key: string): boolean =>
  selection.value?.type === 'cell' && selection.value.row === index + offset.value && selection.value.key === key;
/**
 * 把操作条定位到锚点上方（空间不足时放下方）
 * @param {Element} anchor 锚点
 */
function placeBar(anchor: Element): void {
  const rect = anchor.getBoundingClientRect();
  barPos.value = { top: rect.top - 40 < 8 ? rect.bottom + 6 : rect.top - 40, left: Math.max(8, rect.left) };
}
/**
 * 选中并定位操作条
 * @param {TableSelection} sel 选中对象
 * @param {Element} anchor 锚点
 */
function select(sel: TableSelection, anchor: Element): void {
  selection.value = sel;
  nextTick(() => placeBar(anchor));
}
/**
 * 取消选中
 */
function clearSelection(): void {
  selection.value = null;
  barPos.value = null;
}
/**
 * 点击单元格：选中单元格（再点取消）
 * @param {number} index 当前页行下标
 * @param {string} key 列 key
 * @param {MouseEvent} e 事件
 */
function onCellClick(index: number, key: string, e: MouseEvent): void {
  if (!props.quotable) {
    return;
  }
  const sel: TableSelection = { type: 'cell', row: index + offset.value, key };
  if (selection.value && selKey(selection.value) === selKey(sel)) {
    clearSelection();
    return;
  }
  select(sel, e.currentTarget as Element);
}
/**
 * 点击行手柄：选中整行（再点取消）
 * @param {number} index 当前页行下标
 * @param {MouseEvent} e 事件
 */
function onRowHandle(index: number, e: MouseEvent): void {
  const abs = index + offset.value;
  if (selection.value?.type === 'row' && selection.value.row === abs) {
    clearSelection();
    return;
  }
  const tr = (e.currentTarget as HTMLElement).closest('tr');
  if (tr) {
    select({ type: 'row', row: abs }, tr);
  }
}
// 整表：由卡片右上角「引用」按钮驱动
const tableRating = computed(() => ratings[TABLE_KEY]);
/**
 * 引用整张表
 */
function quoteTable(): void {
  emit('quote', tableQuoteText(props.data, props.totalRows ?? props.data.rows.length));
}
/**
 * 对整张表点赞 / 点踩（再点同一评价取消）
 * @param {'like' | 'dislike'} rating 评价
 */
function rateTable(rating: 'like' | 'dislike'): void {
  if (ratings[TABLE_KEY] === rating) {
    delete ratings[TABLE_KEY];
    return;
  }
  ratings[TABLE_KEY] = rating;
  emit('feedback', { rating, target: tableQuoteText(props.data, props.totalRows ?? props.data.rows.length) });
}
defineExpose({ quoteTable, rateTable, tableRating });
/**
 * 操作条：引用
 */
function doQuote(): void {
  if (selection.value) {
    emit('quote', selText(selection.value));
    clearSelection();
  }
}
/**
 * 操作条：点赞 / 点踩（再点同一评价取消）
 * @param {'like' | 'dislike'} rating 评价
 */
function doRate(rating: 'like' | 'dislike'): void {
  if (!selection.value) {
    return;
  }
  const key = selKey(selection.value);
  if (ratings[key] === rating) {
    delete ratings[key];
  } else {
    ratings[key] = rating;
    emit('feedback', { rating, target: selText(selection.value) });
  }
  clearSelection();
}
const currentRating = computed(() => (selection.value ? ratings[selKey(selection.value)] : undefined));
const selLabel = computed(() => (selection.value?.type === 'cell' ? '已选单元格' : '已选整行'));
/**
 * 点表格 / 操作条外部、滚动或按 Esc 取消选中
 * @param {MouseEvent} e 事件
 */
function onDocDown(e: MouseEvent): void {
  const target = e.target as Node;
  if (barRef.value?.contains(target) || rootRef.value?.contains(target)) {
    return;
  }
  clearSelection();
}
const onKey = (e: KeyboardEvent): void => {
  if (e.key === 'Escape') {
    clearSelection();
  }
};
const onScroll = (e: Event): void => {
  if (selection.value && !barRef.value?.contains(e.target as Node)) {
    clearSelection();
  }
};
onMounted(() => {
  document.addEventListener('mousedown', onDocDown, true);
  document.addEventListener('keydown', onKey);
  window.addEventListener('scroll', onScroll, true);
});
onBeforeUnmount(() => {
  document.removeEventListener('mousedown', onDocDown, true);
  document.removeEventListener('keydown', onKey);
  window.removeEventListener('scroll', onScroll, true);
});
const symbol = computed(() => props.data.currencySymbol ?? '¥');
/**
 * 单元格值格式化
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
// 列宽规则见 computeColumnWidths（UI 验收报告 V2.0 #37）
const colWidths = computed<Record<string, number>>(() =>
  computeColumnWidths({
    columns: props.data.columns,
    rows: props.data.rows,
    containerWidth: Math.max(0, containerWidth.value - (props.quotable ? QUOTE_COL : 0)),
    cellText,
    textWidth: measureTextWidth,
  }),
);
const tableWidth = computed(() => Object.values(colWidths.value).reduce((a, b) => a + b, 0));
// 表头：只有真的被省略才出气泡
const headTruncated = reactive<Record<string, boolean>>({});
/**
 * 鼠标移入表头时测量是否溢出
 * @param {string} key 列 key
 * @param {MouseEvent} e 事件
 */
function checkHead(key: string, e: MouseEvent): void {
  const el = e.currentTarget as HTMLElement;
  headTruncated[key] = el.scrollWidth > el.clientWidth;
}
</script>
<style module lang="less">
.wrap {
  width: 100%;
  overflow-x: auto;
  border: 1px solid var(--ads-border-2);
  border-radius: var(--ads-radius-base);
}
.table {
  min-width: 100%;
  font-size: 14px;
  color: var(--ads-text-1);
  table-layout: fixed;
  border-collapse: collapse;
  th,
  td {
    height: 40px;
    padding: 0 12px;
    text-align: left;
    white-space: nowrap;
    border-bottom: 1px solid var(--ads-border-1);
  }
  th {
    background: var(--ads-fill-1);
  }
  tbody tr:last-child td {
    border-bottom: none;
  }
  tbody tr:hover td {
    background: var(--ads-fill-1);
  }
}
.quotable td:not(.handleTd) {
  cursor: pointer;
}
.handleTh {
  padding: 0 !important;
}
.handleTd {
  padding: 0 !important;
  text-align: center !important;
}
.handle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  padding: 0;
  background: none;
  border: none;
  border-radius: var(--ads-radius-base);
  cursor: pointer;
  opacity: 0;
  transition: opacity 0.15s;
  &:focus-visible {
    opacity: 1;
  }
}
.handleOn {
  opacity: 1;
}
.check {
  pointer-events: none;
}
.table tbody tr:hover .handle {
  opacity: 1;
}
// 选中单元格：品牌色内描边 + 浅底；选中行：浅品牌底
.selCell {
  background: var(--ads-primary-bg) !important;
  box-shadow: inset 0 0 0 1px var(--ads-primary);
}
.selRow td {
  background: var(--ads-primary-bg) !important;
}
.num {
  font-variant-numeric: tabular-nums;
  text-align: right !important;
}
.th {
  display: flex;
  align-items: center;
  gap: 4px;
  width: 100%;
  min-width: 0;
  font-weight: 600;
  color: var(--ads-text-1);
}
.thNum {
  justify-content: flex-end;
}
.label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.cell {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.q {
  flex-shrink: 0;
  color: var(--ads-text-3);
  cursor: help;
  &:hover {
    color: var(--ads-text-2);
  }
}
.empty {
  color: var(--ads-text-3);
  text-align: center !important;
}
</style>

<!-- 操作条挂到 body，不能用 module -->
<style lang="less">
.gtm-table-bar {
  position: fixed;
  z-index: 3000;
  display: flex;
  align-items: center;
  gap: 2px;
  height: 34px;
  padding: 0 4px 0 10px;
  background: @gtm-white;
  border: 1px solid @gtm-border-2;
  border-radius: 9999px;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.08);
}
.gtm-table-bar__label {
  margin-right: 4px;
  font-size: 12px;
  color: @gtm-text-3;
}
.gtm-table-bar__btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 26px;
  padding: 0 10px;
  font-size: 13px;
  color: @gtm-white;
  background: @gtm-primary;
  border: none;
  border-radius: 9999px;
  cursor: pointer;
}
.gtm-table-bar__sep {
  width: 1px;
  height: 14px;
  margin: 0 4px;
  background: @gtm-border-2;
}
.gtm-table-bar__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  padding: 0;
  color: @gtm-text-2;
  background: none;
  border: none;
  border-radius: 50%;
  cursor: pointer;
  &:hover {
    background: @gtm-fill-2;
  }
  &--like {
    color: @gtm-primary;
  }
  &--dislike {
    color: @gtm-border-3;
  }
}
</style>
