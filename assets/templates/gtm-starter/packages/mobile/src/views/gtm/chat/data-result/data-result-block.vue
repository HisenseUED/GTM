<template>
  <section :class="$style.block" :aria-label="data.title">
    <!-- 标题（最长 18 字符，点击展开全文） -->
    <h4 :class="$style.title" @click="titleOpen = !titleOpen">{{ titleOpen ? data.title : shownTitle }}</h4>
    <!-- 元信息：数据范围 · 数据更新时间 -->
    <p :class="$style.meta">数据范围：{{ data.dataRange }} · 更新于 {{ data.dataUpdated }}</p>
    <!-- 搜索 -->
    <label :class="$style.search">
      <icon-search :size="14" />
      <input v-model="keyword" :class="$style.searchInput" placeholder="搜索数据" aria-label="搜索数据" />
      <icon-close-circle v-if="keyword" :size="14" @click="keyword = ''" />
    </label>
    <!-- 计数 + 工具栏 -->
    <div :class="$style.toolbar">
      <span :class="$style.count">共 {{ totalRows }} 行 · 匹配 {{ matchedRows }} 行</span>
      <div :class="$style.tools">
        <!-- 下载：点击后在图标下方弹出格式浮窗 -->
        <gtm-popover-menu v-model:show="exportOpen" :actions="exportActions" @select="onExportSelect">
          <button type="button" :class="$style.tool" aria-label="导出">
            <gtm-icon name="download" :size="20" />
          </button>
        </gtm-popover-menu>
        <button type="button" :class="$style.tool" aria-label="全屏查看" @click="fullOpen = true">
          <icon-fullscreen :size="18" />
        </button>
      </div>
    </div>
    <!-- 视图区 -->
    <div :class="$style.view">
      <template v-if="view === 'table'">
        <result-table :data="data" :rows="pagedRows" />
        <p :class="$style.total">
          共 {{ matchedRows }} 行 · 第 {{ page }}/{{ totalPages }} 页<template v-if="overLimit">（仅展示前 {{ MAX_FRONTEND }} 行）</template>
        </p>
        <gtm-pager :page="page" :page-size="PAGE_SIZE" :total="displayCount" @change="page = $event" />
      </template>
      <template v-else>
        <gtm-data-chart ref="chartRef" :data="processedData" :view="view" />
        <button type="button" :class="$style.toTable" @click="view = 'table'">
          查看数据表格（前 {{ Math.min(matchedRows, MAX_FRONTEND) }} 行）<van-icon name="arrow" size="12" />
        </button>
      </template>
    </div>
    <!-- 结论摘要 -->
    <p v-if="data.summary" :class="$style.summary">{{ data.summary }}</p>
    <!-- 明细数据附件（PRD 5.1.3.6）：超过 100 行时提供全部明细下载 -->
    <div v-if="matchedRows > MAX_FRONTEND" :class="$style.attach">
      <span :class="$style.attachName">明细数据.xlsx（共 {{ matchedRows }} 行）</span>
      <button type="button" :class="$style.attachBtn" @click="onExportDetail">下载</button>
    </div>
    <!-- 全屏查看：筛选、排序、切换表格 / 图表都在这里 -->
    <van-popup
      v-model:show="fullOpen"
      position="bottom"
      teleport="body"
      :style="{ height: '100%' }"
      :class="$style.fullPopup"
    >
      <header :class="$style.fullHead">
        <h4 :class="$style.fullTitle">{{ data.title }}</h4>
        <button type="button" :class="$style.fullClose" aria-label="退出全屏" @click="fullOpen = false">
          <icon-fullscreen-exit :size="20" />
        </button>
      </header>
      <p :class="$style.meta">数据范围：{{ data.dataRange }} · 更新于 {{ data.dataUpdated }}</p>
      <!-- 搜索（与块内一致） -->
      <label :class="$style.search">
        <icon-search :size="14" />
        <input v-model="keyword" :class="$style.searchInput" placeholder="搜索数据" aria-label="搜索数据" />
        <icon-close-circle v-if="keyword" :size="14" @click="keyword = ''" />
      </label>
      <div :class="$style.toolbar">
        <span :class="$style.count">共 {{ totalRows }} 行 · 匹配 {{ matchedRows }} 行</span>
        <div :class="$style.tools">
          <button
            type="button"
            :class="[$style.tool, filters.length > 0 && $style.toolActive]"
            aria-label="筛选"
            @click="filterOpen = true"
          >
            <icon-filter :size="18" />
          </button>
          <button
            type="button"
            :class="[$style.tool, (sortActive || draftSorts.length > 0) && $style.toolActive]"
            aria-label="排序"
            @click="openSort"
          >
            <icon-sort :size="18" />
          </button>
          <button type="button" :class="$style.tool" aria-label="切换视图类型" @click="viewOpen = true">
            <icon-list :size="18" />
          </button>
        </div>
      </div>
      <div :class="$style.fullBody">
        <template v-if="view === 'table'">
          <result-table :data="data" :rows="pagedRows" />
          <p :class="$style.total">
            共 {{ matchedRows }} 行 · 第 {{ page }}/{{ totalPages }} 页<template v-if="overLimit">（仅展示前 {{ MAX_FRONTEND }} 行）</template>
          </p>
          <gtm-pager :page="page" :page-size="PAGE_SIZE" :total="displayCount" @change="page = $event" />
        </template>
        <gtm-data-chart v-else :data="processedData" :view="view" />
      </div>
      <!-- 次要按钮：返回对话 -->
      <footer :class="$style.fullFoot">
        <van-button block round plain type="primary" :class="$style.backBtn" @click="fullOpen = false">返回</van-button>
      </footer>
    </van-popup>
    <!-- 筛选面板：每条规则一张卡片，维度 / 条件为「标签 + 值 + 箭头」设置项，值为输入项 -->
    <gtm-sheet
      v-model:show="filterOpen"
      :title="pickerOpen ? picker.title : '添加筛选（维度 / 值）'"
      gray
      :show-back="pickerOpen"
      @back="pickerOpen = false"
    >
      <template v-if="!pickerOpen">
      <!-- 顶部：添加筛选（绿框按钮） -->
      <van-button plain round block type="primary" :class="$style.addBtn" @click="addFilter">
        <icon-plus :size="14" /> 添加筛选
      </van-button>
      <p v-if="!filters.length" :class="$style.empty">暂无筛选条件</p>
      <div v-for="(f, i) in filters" :key="i" :class="$style.rule">
        <div :class="$style.ruleHead">
          <span :class="$style.ruleTitle">筛选 {{ i + 1 }}</span>
          <button type="button" :class="$style.del" aria-label="删除该筛选" @click="removeFilter(i)">删除</button>
        </div>
        <div :class="$style.cells">
          <button type="button" :class="$style.cell" @click="openFilterKey(f)">
            <span :class="$style.cellLabel">维度</span>
            <span :class="$style.cellRight">
              <span :class="$style.cellValue">{{ optionLabel(columnOptions, f.key) }}</span>
              <van-icon name="arrow" size="16" :class="$style.arrow" />
            </span>
          </button>
          <button type="button" :class="$style.cell" @click="openFilterOp(f)">
            <span :class="$style.cellLabel">条件</span>
            <span :class="$style.cellRight">
              <span :class="$style.cellValue">{{ optionLabel(operatorOptions, f.op) }}</span>
              <van-icon name="arrow" size="16" :class="$style.arrow" />
            </span>
          </button>
          <label :class="$style.cell">
            <span :class="$style.cellLabel">值</span>
            <input v-model="f.value" :class="$style.cellInput" placeholder="请输入" aria-label="筛选值" />
          </label>
        </div>
      </div>
      </template>
      <!-- 设置项选择：在本弹窗内切换为选项列表（左上角返回），不再叠加第二层弹窗 -->
      <ul v-else :class="$style.viewList">
        <li
          v-for="opt in picker.options"
          :key="opt.value"
          :class="[$style.viewItem, picker.current === opt.value && $style.viewItemActive]"
          @click="pickOption(opt.value)"
        >
          {{ opt.label }}
          <icon-check v-if="picker.current === opt.value" :size="16" />
        </li>
      </ul>
      <template v-if="!pickerOpen" #footer>
        <van-button block round @click="onResetFilter">重置</van-button>
        <van-button block round type="primary" @click="filterOpen = false">应用</van-button>
      </template>
    </gtm-sheet>
    <!-- 排序面板（多层级，按添加顺序） -->
    <gtm-sheet
      v-model:show="sortOpen"
      :title="pickerOpen ? picker.title : '排序（按添加顺序多层级）'"
      gray
      :show-back="pickerOpen"
      @back="pickerOpen = false"
    >
      <template v-if="!pickerOpen">
      <!-- 顶部：添加排序（绿框按钮） -->
      <van-button plain round block type="primary" :class="$style.addBtn" @click="addSort">
        <icon-plus :size="14" /> 添加排序
      </van-button>
      <p v-if="!draftSorts.length" :class="$style.empty">暂无排序规则</p>
      <div v-for="(s, i) in draftSorts" :key="i" :class="$style.rule">
        <div :class="$style.ruleHead">
          <span :class="$style.idx">{{ i + 1 }}</span>
          <span :class="$style.ruleTitle">排序层级 {{ i + 1 }}</span>
          <button type="button" :class="$style.del" aria-label="删除该排序" @click="removeSort(i)">删除</button>
        </div>
        <div :class="$style.cells">
          <button type="button" :class="$style.cell" @click="openSortKey(s)">
            <span :class="$style.cellLabel">排序列</span>
            <span :class="$style.cellRight">
              <span :class="$style.cellValue">{{ optionLabel(columnOptions, s.key) }}</span>
              <van-icon name="arrow" size="16" :class="$style.arrow" />
            </span>
          </button>
          <button type="button" :class="$style.cell" @click="openSortDir(s)">
            <span :class="$style.cellLabel">排序方向</span>
            <span :class="$style.cellRight">
              <span :class="$style.cellValue">{{ optionLabel(dirOptions, s.dir) }}</span>
              <van-icon name="arrow" size="16" :class="$style.arrow" />
            </span>
          </button>
        </div>
      </div>
      </template>
      <!-- 设置项选择：在本弹窗内切换为选项列表（左上角返回），不再叠加第二层弹窗 -->
      <ul v-else :class="$style.viewList">
        <li
          v-for="opt in picker.options"
          :key="opt.value"
          :class="[$style.viewItem, picker.current === opt.value && $style.viewItemActive]"
          @click="pickOption(opt.value)"
        >
          {{ opt.label }}
          <icon-check v-if="picker.current === opt.value" :size="16" />
        </li>
      </ul>
      <template v-if="!pickerOpen" #footer>
        <van-button block round @click="onResetSort">重置</van-button>
        <van-button block round type="primary" @click="onApplySort">应用</van-button>
      </template>
    </gtm-sheet>
    <!-- 视图类型 -->
    <gtm-sheet v-model:show="viewOpen" title="切换表格 / 图表">
      <ul :class="$style.viewList">
        <li
          v-for="opt in VIEW_OPTIONS"
          :key="opt.type"
          :class="[$style.viewItem, view === opt.type && $style.viewItemActive]"
          @click="pickView(opt.type)"
        >
          {{ opt.label }}
          <icon-check v-if="view === opt.type" :size="16" />
        </li>
      </ul>
    </gtm-sheet>
  </section>
</template>
<script setup lang="ts">
/*
 * @Description: 移动端对话内数据结果块（对应 PC 的 DataResultBlock，数据管道共用 useDataResult）：
 *   标题 / 元信息 / 搜索 / 计数 + 工具栏（筛选、排序、切换视图、导出）/ 表格（10 行/页，前 100 行）或图表。
 *   筛选 / 排序 / 视图切换收进全屏查看，以底部弹出面板设置；导出：表格 → CSV，图表 → PNG
 */
import { computed, ref, watch } from 'vue';
import { showToast } from 'vant';
import {
  IconCheck,
  IconCloseCircle,
  IconFilter,
  IconFullscreen,
  IconFullscreenExit,
  IconList,
  IconPlus,
  IconSearch,
  IconSort,
} from '@arco-design/web-vue/es/icon';
import GtmDataChart from '@chatbi/shared/components/GtmDataChart/index.vue';
import {
  FILTER_OPERATORS as OPERATORS,
  MAX_FRONTEND,
  PAGE_SIZE,
  SORT_DIRS,
  VIEW_OPTIONS,
  useDataResult,
} from '@chatbi/shared/composables/gtm/use-data-result';
import type { IFilterCond, ISortRule } from '@chatbi/shared/composables/gtm/use-data-result';
import type { DataViewType, IDataResult } from '@chatbi/shared/types/gtm-data';
import { displayTitle } from '@chatbi/shared/utils/gtm-data/chart-title';
import { downloadCsv, downloadDetailXlsx, downloadPng, downloadXlsxRows } from '@chatbi/shared/utils/gtm-data/export';
import GtmIcon from '@/components/gtm/gtm-icon.vue';
import GtmPager from '@/components/gtm/gtm-pager.vue';
import GtmPopoverMenu from '@/components/gtm/gtm-popover-menu.vue';
import GtmSheet from '@/components/gtm/gtm-sheet.vue';
import ResultTable from './result-table.vue';
interface Props {
  data: IDataResult; // 数据结果
}
const props = defineProps<Props>();

const {
  view,
  columns,
  page,
  keyword,
  filters,
  addFilter,
  removeFilter,
  draftSorts,
  sortActive,
  addSort,
  removeSort,
  applySort,
  resetSort,
  processedRows,
  processedData,
  totalRows,
  matchedRows,
  totalPages,
  overLimit,
  pagedRows,
} = useDataResult(() => props.data);
const chartRef = ref<InstanceType<typeof GtmDataChart> | null>(null);
const titleOpen = ref(false);
const filterOpen = ref(false);
const sortOpen = ref(false);
const exportOpen = ref(false);
const viewOpen = ref(false);
// 全屏查看
const fullOpen = ref(false);
// 设置项选项
interface IPickOption {
  label: string;
  value: string;
}
// 设置项选择面板状态（标题 / 选项 / 当前值 / 选中回调）
interface IPickerState {
  title: string;
  options: IPickOption[];
  current: string;
  apply: (value: string) => void;
}
// 设置项选择：在筛选 / 排序弹窗内切换显示，不叠加第二层弹窗
const pickerOpen = ref(false);
// 筛选 / 排序弹窗关闭后，回到规则视图
watch([filterOpen, sortOpen], ([filter, sort]) => {
  if (!filter && !sort) {
    pickerOpen.value = false;
  }
});
const picker = ref<IPickerState>({ title: '', options: [], current: '', apply: () => undefined });
// 列选项（筛选维度 / 排序列共用）
const columnOptions = computed<IPickOption[]>(() => columns.value.map((c) => ({ label: c.label, value: c.key })));
// 筛选条件选项
const operatorOptions: IPickOption[] = OPERATORS.map((o) => ({ label: o.label, value: o.value }));
// 排序方向选项
const dirOptions: IPickOption[] = SORT_DIRS.map((d) => ({ label: d.label, value: d.value }));
// 导出格式选项（PNG 需要图表，表格视图下置灰）
type ExportKey = 'csv' | 'xlsx' | 'png';
const exportActions = computed<{ text: string; key: ExportKey; disabled: boolean }[]>(() => [
  { key: 'csv', text: 'CSV', disabled: false },
  { key: 'xlsx', text: 'Excel', disabled: false },
  { key: 'png', text: 'PNG（图片）', disabled: view.value === 'table' },
]);
/**
 * 浮窗选中导出格式
 * @param {{ key: ExportKey }} action 选中项
 */
function onExportSelect(action: { key?: string }): void {
  onExport(action.key as ExportKey);
}
const shownTitle = computed(() => displayTitle(props.data.title));
// 前端展示行数（最多前 100 行），用于翻页器总数
const displayCount = computed(() => Math.min(matchedRows.value, MAX_FRONTEND));
/**
 * 取选项文案（找不到时返回空串）
 * @param {IPickOption[]} options 选项
 * @param {string} value 值
 * @returns {string} 文案
 */
function optionLabel(options: IPickOption[], value: string): string {
  return options.find((o) => o.value === value)?.label ?? '';
}
/**
 * 打开设置项选择面板
 * @param {IPickerState} state 面板状态
 */
function openPicker(state: IPickerState): void {
  picker.value = state;
  pickerOpen.value = true;
}
/**
 * 选中选项：回写并关闭面板
 * @param {string} value 选中值
 */
function pickOption(value: string): void {
  picker.value.apply(value);
  pickerOpen.value = false;
}
/**
 * 选择筛选维度
 * @param {IFilterCond} f 筛选条件
 */
function openFilterKey(f: IFilterCond): void {
  openPicker({ title: '筛选维度', options: columnOptions.value, current: f.key, apply: (v) => (f.key = v) });
}
/**
 * 选择筛选条件
 * @param {IFilterCond} f 筛选条件
 */
function openFilterOp(f: IFilterCond): void {
  openPicker({
    title: '筛选条件',
    options: operatorOptions,
    current: f.op,
    apply: (v) => {
      const op = OPERATORS.find((o) => o.value === v);
      if (op) {
        f.op = op.value;
      }
    },
  });
}
/**
 * 选择排序列
 * @param {ISortRule} rule 排序规则
 */
function openSortKey(rule: ISortRule): void {
  openPicker({ title: '排序列', options: columnOptions.value, current: rule.key, apply: (v) => (rule.key = v) });
}
/**
 * 选择排序方向
 * @param {ISortRule} rule 排序规则
 */
function openSortDir(rule: ISortRule): void {
  openPicker({
    title: '排序方向',
    options: dirOptions,
    current: rule.dir,
    apply: (v) => {
      const dir = SORT_DIRS.find((d) => d.value === v);
      if (dir) {
        rule.dir = dir.value;
      }
    },
  });
}
/**
 * 打开排序面板（空时默认带一条规则）
 */
function openSort(): void {
  if (!draftSorts.length) {
    addSort();
  }
  sortOpen.value = true;
}
/**
 * 重置筛选：清空全部筛选条件并关闭
 */
function onResetFilter(): void {
  filters.splice(0, filters.length);
  filterOpen.value = false;
}
/**
 * 应用排序并关闭
 */
function onApplySort(): void {
  applySort();
  sortOpen.value = false;
}
/**
 * 重置排序并关闭
 */
function onResetSort(): void {
  resetSort();
  sortOpen.value = false;
}
/**
 * 选择视图
 * @param {DataViewType} type 视图
 */
function pickView(type: DataViewType): void {
  view.value = type;
  viewOpen.value = false;
}
/**
 * 导出：CSV / Excel 取当前排序、筛选后的结果；PNG 取当前图表
 * @param {ExportKey} key 导出格式
 */
function onExport(key: ExportKey): void {
  exportOpen.value = false;
  if (key === 'csv' || key === 'xlsx') {
    // 无数据 / 超限时返回提示，不生成文件（PRD 5.1.4.4）
    const tip = key === 'csv' ? downloadCsv(props.data, processedRows.value) : downloadXlsxRows(props.data, processedRows.value);
    showToast(tip || (key === 'csv' ? '已导出 CSV' : '已导出 Excel'));
    return;
  }
  const url = chartRef.value?.getDataURL();
  if (!url) {
    showToast('图表尚未就绪，请稍后再试');
    return;
  }
  downloadPng(props.data, url);
  showToast('已导出图表 PNG');
}
/**
 * 下载明细数据附件（当前筛选 / 排序后的全部行，单次上限 10,000 行）
 */
function onExportDetail(): void {
  showToast(downloadDetailXlsx(props.data, processedRows.value) || '已导出明细数据');
}
</script>
<style module lang="less">
.block {
  box-sizing: border-box;
  width: 100%;
  padding: 12px;
  background: @gtm-white;
  border: 1px solid @gtm-border-2;
  border-radius: @gtm-radius-12;
}
.title {
  margin: 0;
  font-size: @gtm-font-14;
  font-weight: 600;
  line-height: 22px;
  color: @gtm-text-1;
  word-break: break-all;
}
.meta {
  margin: 2px 0 0;
  font-size: @gtm-font-12;
  line-height: 18px;
  color: @gtm-text-3;
}
.search {
  display: flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 10px;
  margin-top: 10px;
  color: @gtm-text-3;
  background: @gtm-fill-1;
  border-radius: 16px;
}
.searchInput {
  flex: 1;
  min-width: 0;
  font-size: @gtm-font-14;
  color: @gtm-text-1;
  background: transparent;
  border: none;
  outline: none;
  &::placeholder {
    color: @gtm-text-3;
  }
}
.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 4px 8px;
  margin: 8px 0;
}
.count {
  white-space: nowrap;
  font-size: @gtm-font-12;
  color: @gtm-text-3;
}
.tools {
  display: flex;
  margin-left: auto;
  gap: 2px;
}
.tool {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  color: @gtm-text-2;
  background: none;
  border: none;
  border-radius: 50%;
}
// 已添加筛选 / 排序：图标为品牌色
.toolActive {
  color: @gtm-primary;
}
.view {
  width: 100%;
}
// 全屏查看：整屏白底，标题栏 + 工具栏固定，内容区滚动
.fullPopup {
  display: flex;
  flex-direction: column;
  padding: 0 16px;
  background: @gtm-white;
}
.fullHead {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-top: calc(12px + env(safe-area-inset-top));
}
.fullTitle {
  flex: 1;
  margin: 0;
  font-size: @gtm-font-16;
  font-weight: 600;
  line-height: 24px;
  color: @gtm-text-1;
  word-break: break-all;
}
.fullClose {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  color: @gtm-text-2;
  background: none;
  border: none;
}
.fullBody {
  flex: 1;
  min-height: 0;
  padding-bottom: 0;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}
.fullFoot {
  flex-shrink: 0;
  // 按钮上方留 8px，不加分割线
  padding: 8px 0 calc(8px + env(safe-area-inset-bottom));
}
// 次要按钮：主题色边框 + 主题色文字，透明底
.backBtn {
  --van-button-plain-background: transparent;
}
.total {
  margin: 8px 0 0;
  font-size: @gtm-font-12;
  color: @gtm-text-3;
}
.summary {
  margin: 10px 0 0;
  font-size: @gtm-font-14;
  line-height: 22px;
  color: @gtm-text-2;
}
.empty {
  margin: 0 0 12px;
  font-size: @gtm-font-14;
  color: @gtm-text-3;
}
// 筛选 / 排序行
// 规则卡片：浅灰底圆角 12，内含设置项
.rule {
  margin-bottom: 12px;
  padding: 0 12px;
  background: @gtm-white;
  border-radius: @gtm-radius-12;
}
.ruleHead {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 44px;
}
.ruleTitle {
  flex: 1;
  font-size: @gtm-font-14;
  font-weight: 600;
  color: @gtm-text-1;
}
.cells {
  border-top: 1px solid @gtm-border-2;
}
// 设置项：高 46 / 左标签 + 右值 + 箭头 / 项间分割线
.cell {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  height: 46px;
  padding: 0;
  font-size: @gtm-font-14;
  text-align: left;
  background: transparent;
  border: none;
  & + & {
    border-top: 1px solid @gtm-border-2;
  }
}
.cellLabel {
  flex-shrink: 0;
  width: 64px;
  color: @gtm-text-1;
}
.cellRight {
  display: flex;
  flex: 1;
  justify-content: flex-end;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.cellValue {
  .text-ellipsis();
  min-width: 0;
  text-align: right;
  color: @gtm-text-1;
}
.arrow {
  flex-shrink: 0;
  color: @gtm-text-3;
}
// 值输入：右对齐，无边框
.cellInput {
  flex: 1;
  min-width: 0;
  padding: 0;
  font-size: @gtm-font-14;
  text-align: right;
  color: @gtm-text-1;
  background: transparent;
  border: none;
  outline: none;
}
.idx {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  font-size: 11px;
  color: @gtm-text-3;
  background: @gtm-fill-2;
  border-radius: 50%;
}
.del {
  flex-shrink: 0;
  height: 28px;
  padding: 0;
  font-size: @gtm-font-14;
  color: @gtm-danger;
  background: none;
  border: none;
}
// 顶部「添加筛选 / 添加排序」：绿框按钮
.addBtn {
  // 绿框按钮：透明底（不叠白色）、高度 36
  --van-button-plain-background: transparent;
  --van-button-default-height: 36px;
  --van-button-default-font-size: @gtm-font-14;
  --van-button-border-width: 0.5px;
  margin-bottom: 12px;
}
.viewList {
  padding: 0;
  margin: 0;
  list-style: none;
}
.viewItem {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 48px;
  font-size: @gtm-font-16;
  color: @gtm-text-1;
  border-bottom: 0.5px solid @gtm-fill-2;
}
.viewItemDisabled {
  color: @gtm-text-3;
}
.attach {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 10px;
  padding: 8px 12px;
  background: @gtm-fill-1;
  border-radius: @gtm-radius-8;
}
.attachName {
  font-size: @gtm-font-12;
  color: @gtm-text-1;
}
.attachBtn {
  padding: 0;
  font-size: @gtm-font-12;
  color: @gtm-primary;
  background: none;
  border: none;
}
.toTable {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  margin-top: 8px;
  padding: 0;
  font-size: @gtm-font-12;
  color: @gtm-primary;
  background: none;
  border: none;
}
.viewItemActive {
  color: @gtm-primary;
}
</style>
