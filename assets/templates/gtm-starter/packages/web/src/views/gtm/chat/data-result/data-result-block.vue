<script setup lang="ts">
/*
 * @Description: 对话内数据结果块（同步自海外智能投放助手 Hilnsight DataResultBlock）：
 *   标题（18 字符截断）+ 元信息（数据范围 / 更新时间）+ 工具栏（搜索 / 筛选 / 排序 / 类型切换 / 导出）+ 表格或图表。
 *   数据管道（useDataResult）：处理后行 = 排序( 筛选( 搜索(rows) ) )，表格与图表共用；
 *   表格默认 10 行/页，前端最多展示前 100 行；导出可选 CSV / Excel / PNG（PNG 需先切换到图表）
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { NButton, NDropdown, NInput, NSelect, NTooltip, useMessage } from 'naive-ui';
import type { DropdownOption } from 'naive-ui';
import {
  IconClose,
  IconDownload,
  IconFilter,
  IconList,
  IconPlus,
  IconQuote,
  IconSearch,
  IconSort,
  IconThumbDown,
  IconThumbDownFill,
  IconThumbUp,
  IconThumbUpFill,
} from '@arco-design/web-vue/es/icon';
import ChartView from '@chatbi/shared/components/GtmDataChart/index.vue';
import {
  FILTER_OPERATORS as OPERATORS,
  MAX_FRONTEND,
  PAGE_SIZE,
  SORT_DIRS,
  VIEW_OPTIONS,
  useDataResult,
} from '@chatbi/shared/composables/gtm/use-data-result';
import type { DataViewType, IDataResult } from '@chatbi/shared/types/gtm-data';
import { displayTitle, isTitleTruncated } from '@chatbi/shared/utils/gtm-data/chart-title';
import { downloadCsv, downloadDetailXlsx, downloadPng, downloadXlsxRows } from '@chatbi/shared/utils/gtm-data/export';
import type { ITableFeedback } from '@chatbi/shared/utils/gtm-data/table-quote';
import ResultTable from './result-table.vue';
import TablePager from './table-pager.vue';
interface Props {
  data: IDataResult; // 数据结果
}
const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'quote', text: string): void;
  (e: 'feedback', payload: ITableFeedback): void;
}>();
const message = useMessage();
// 表格组件引用（整表引用 / 评价由卡片右上角驱动）
const tableRef = ref<InstanceType<typeof ResultTable> | null>(null);
const tableRating = computed(() => tableRef.value?.tableRating);
const {
  view,
  columns,
  page,
  keyword,
  filters,
  filterActive,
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
// 图表实例引用（用于导出 PNG）
const chartViewRef = ref<InstanceType<typeof ChartView> | null>(null);
const columnOptions = computed(() => columns.value.map((c) => ({ label: c.label, value: c.key })));
// 浮层：同一时间只开一个
const filterOpen = ref(false);
const sortOpen = ref(false);
const menuOpen = ref(false);
/**
 * 切换浮层（互斥）
 * @param {'filter' | 'sort' | 'menu'} name 浮层
 */
function togglePanel(name: 'filter' | 'sort' | 'menu'): void {
  const next = { filter: !filterOpen.value, sort: !sortOpen.value, menu: !menuOpen.value }[name];
  filterOpen.value = name === 'filter' && next;
  sortOpen.value = name === 'sort' && next;
  menuOpen.value = name === 'menu' && next;
}
/**
 * 选择视图
 * @param {DataViewType} type 视图
 */
function pickView(type: DataViewType): void {
  view.value = type;
  menuOpen.value = false;
}
/**
 * 应用排序并关闭面板
 */
function handleApplySort(): void {
  applySort();
  sortOpen.value = false;
}
// 导出格式选项：表格数据可导出 CSV / Excel，图表需切换到图表视图后导出 PNG
const exportOptions = computed<DropdownOption[]>(() => [
  { label: '导出 CSV', key: 'csv' },
  { label: '导出 Excel', key: 'xlsx' },
  { label: view.value === 'table' ? '导出 PNG（需先切换到图表）' : '导出 PNG', key: 'png', disabled: view.value === 'table' },
]);
/**
 * 按所选格式导出：CSV / Excel 为当前排序、筛选后的表格数据；PNG 为当前图表
 * @param {string} key 格式
 */
function onExport(key: string): void {
  if (key === 'csv' || key === 'xlsx') {
    // 无数据 / 超限时返回提示，不生成文件（PRD 5.1.4.4）
    const tip = key === 'csv' ? downloadCsv(props.data, processedRows.value) : downloadXlsxRows(props.data, processedRows.value);
    if (tip) {
      message.warning(tip);
      return;
    }
    message.success(key === 'csv' ? '已导出 CSV' : '已导出 Excel');
    return;
  }
  const url = chartViewRef.value?.getDataURL();
  if (!url) {
    message.warning('图表尚未就绪，请稍后再试');
    return;
  }
  downloadPng(props.data, url);
  message.success('已导出图表 PNG');
}
// 查询命中总行数超过前端展示上限（100 行）：显示截断黄条，提供明细附件
const isTruncated = computed(() => totalRows.value > MAX_FRONTEND);
// 超限时图表只绘制前 10 条，完整明细请看表格
const CHART_TOP_N = 10;
const chartData = computed<IDataResult>(() =>
  isTruncated.value ? { ...processedData.value, rows: processedData.value.rows.slice(0, CHART_TOP_N) } : processedData.value,
);
/**
 * 下载明细数据附件（当前筛选 / 排序后的全部行，单次上限 10,000 行）
 */
function onExportDetail(): void {
  const tip = downloadDetailXlsx(props.data, processedRows.value);
  if (tip) {
    message.warning(tip);
    return;
  }
  message.success('已导出明细数据');
}
const shownTitle = computed(() => displayTitle(props.data.title));
const titleTruncated = computed(() => isTitleTruncated(props.data.title));
/**
 * 点击面板外部关闭浮层（Naive 下拉选项挂在 body，点选项不应关闭面板）
 * @param {MouseEvent} e 点击事件
 */
function closeAllPanels(e: MouseEvent): void {
  const el = e.target as HTMLElement | null;
  if (el?.closest('.n-base-select-menu, .n-popover, .v-binder-follower-content')) {
    return;
  }
  filterOpen.value = false;
  sortOpen.value = false;
  menuOpen.value = false;
}
onMounted(() => document.addEventListener('click', closeAllPanels));
onBeforeUnmount(() => document.removeEventListener('click', closeAllPanels));
</script>
<template>
  <section :class="['dr', 'gtm-ads']" :aria-label="data.title">
    <!-- 整表引用 / 评价（仅表格视图）：右上角「引用」，其右侧为有用 / 没用 -->
    <div v-if="view === 'table'" class="dr__quote">
      <button type="button" class="dr__quote-btn" @click="tableRef?.quoteTable()">
        <icon-quote :size="14" />引用
      </button>
      <button type="button" :class="['dr__quote-rate', tableRating === 'like' && 'dr__quote-rate--like']" aria-label="有用" title="有用" @click="tableRef?.rateTable('like')">
        <icon-thumb-up-fill v-if="tableRating === 'like'" :size="15" />
        <icon-thumb-up v-else :size="15" />
      </button>
      <button type="button" :class="['dr__quote-rate', tableRating === 'dislike' && 'dr__quote-rate--dislike']" aria-label="没用" title="没用" @click="tableRef?.rateTable('dislike')">
        <icon-thumb-down-fill v-if="tableRating === 'dislike'" :size="15" />
        <icon-thumb-down v-else :size="15" />
      </button>
    </div>
    <!-- 标题（最长 18 字符，悬浮显示全文） -->
    <header :class="['dr__head', view === 'table' && 'dr__head--quote']">
      <n-tooltip :disabled="!titleTruncated" placement="top">
        <template #trigger>
          <h4 class="dr__title" data-no-ellipsis-tip>{{ shownTitle }}</h4>
        </template>
        {{ data.title }}
      </n-tooltip>
    </header>
    <!-- 元信息条：数据范围 · 数据更新时间 -->
    <div class="dr__meta">
      <span class="dr__meta-item">数据范围：{{ data.dataRange }}</span>
      <span class="dr__meta-dot">·</span>
      <span class="dr__meta-item">更新于 {{ data.dataUpdated }}</span>
    </div>
    <!-- 工具栏：搜索 / 筛选 / 排序 / 类型切换 / 导出 -->
    <div class="dr__toolbar">
      <div class="dr__search">
        <n-input v-model:value="keyword" size="small" class="dr__search-input" placeholder="搜索数据" clearable>
          <template #prefix>
            <icon-search :size="14" />
          </template>
        </n-input>
        <span class="dr__count">共 {{ totalRows }} 行 · 匹配 {{ matchedRows }} 行</span>
      </div>
      <div class="dr__tools">
        <!-- 筛选（漏斗） -->
        <div class="dr__pop">
          <n-tooltip placement="top">
            <template #trigger>
              <button
                type="button"
                class="dr__tool-btn"
                :class="{ 'dr__tool-btn--active': filterActive || filterOpen }"
                aria-label="筛选"
                @click.stop="togglePanel('filter')"
              >
                <icon-filter :size="16" />
              </button>
            </template>
            筛选
          </n-tooltip>
          <div v-if="filterOpen" class="dr__panel dr__panel--filter" @click.stop>
            <p class="dr__panel-title">添加筛选（维度 / 值）</p>
            <div v-if="!filters.length" class="dr__panel-empty">暂无筛选条件</div>
            <div v-for="(f, i) in filters" :key="i" class="dr__filter-row">
              <n-select v-model:value="f.key" size="small" class="dr__f-col" :options="columnOptions" />
              <n-select v-model:value="f.op" size="small" class="dr__f-op" :options="OPERATORS" />
              <n-input v-model:value="f.value" size="small" class="dr__f-val" placeholder="值" />
              <button type="button" class="dr__row-del" aria-label="删除该筛选" @click="removeFilter(i)">
                <icon-close :size="14" />
              </button>
            </div>
            <button type="button" class="dr__panel-add" @click="addFilter">
              <icon-plus :size="14" />
              添加筛选
            </button>
          </div>
        </div>
        <!-- 排序 -->
        <div class="dr__pop">
          <n-tooltip placement="top">
            <template #trigger>
              <button
                type="button"
                class="dr__tool-btn"
                :class="{ 'dr__tool-btn--active': sortActive || sortOpen }"
                aria-label="排序"
                @click.stop="togglePanel('sort')"
              >
                <icon-sort :size="16" />
              </button>
            </template>
            排序
          </n-tooltip>
          <div v-if="sortOpen" class="dr__panel dr__panel--sort" @click.stop>
            <p class="dr__panel-title">排序（按添加顺序多层级）</p>
            <div v-if="!draftSorts.length" class="dr__panel-empty">暂无排序规则</div>
            <div v-for="(s, i) in draftSorts" :key="i" class="dr__sort-row">
              <span class="dr__sort-idx">{{ i + 1 }}</span>
              <n-select v-model:value="s.key" size="small" class="dr__s-col" :options="columnOptions" />
              <n-select v-model:value="s.dir" size="small" class="dr__s-dir" :options="SORT_DIRS" />
              <button type="button" class="dr__row-del" aria-label="删除该排序" @click="removeSort(i)">
                <icon-close :size="14" />
              </button>
            </div>
            <button type="button" class="dr__panel-add" @click="addSort">
              <icon-plus :size="14" />
              添加排序
            </button>
            <div class="dr__panel-foot">
              <n-button size="small" @click="resetSort">重置</n-button>
              <n-button size="small" type="primary" @click="handleApplySort">应用</n-button>
            </div>
          </div>
        </div>
        <!-- 类型切换 -->
        <div class="dr__pop">
          <n-tooltip placement="top">
            <template #trigger>
              <button
                type="button"
                class="dr__tool-btn"
                :class="{ 'dr__tool-btn--active': menuOpen }"
                aria-label="切换视图类型"
                @click.stop="togglePanel('menu')"
              >
                <icon-list :size="16" />
              </button>
            </template>
            切换表格 / 图表
          </n-tooltip>
          <ul v-if="menuOpen" class="dr__menu" @click.stop>
            <li
              v-for="opt in VIEW_OPTIONS"
              :key="opt.type"
              class="dr__menu-item"
              :class="{ 'dr__menu-item--active': view === opt.type }"
              @click="pickView(opt.type)"
            >
              <span class="dr__menu-icon" aria-hidden="true">
                <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
                  <template v-if="opt.type === 'table'"><rect x="2" y="3" width="12" height="10" rx="1" /><path d="M2 6.5h12M6 3v10" /></template>
                  <template v-else-if="opt.type === 'bar'"><path d="M3 13V8M8 13V4M13 13V9" /></template>
                  <template v-else-if="opt.type === 'hbar'"><path d="M3 4h7M3 8h10M3 12h5" /></template>
                  <template v-else-if="opt.type === 'line'"><path d="M2 11l4-4 3 2 5-6" /></template>
                  <template v-else-if="opt.type === 'area'"><path d="M2 11l4-4 3 2 5-6V13H2z" fill="currentColor" fill-opacity="0.25" /></template>
                  <template v-else-if="opt.type === 'pie'"><circle cx="8" cy="8" r="5.5" /><path d="M8 8V2.5M8 8l4.5 3" /></template>
                  <template v-else-if="opt.type === 'funnel'"><path d="M2 3h12l-3.5 5v4L5.5 13V8z" /></template>
                  <template v-else><path d="M3 13V8M13 13V6M2 11l5-4 4 2 4-5" /></template>
                </svg>
              </span>
              <span class="dr__menu-label">{{ opt.label }}</span>
            </li>
          </ul>
        </div>
        <!-- 导出：可选 CSV / Excel / PNG -->
        <n-dropdown trigger="click" placement="bottom-end" :options="exportOptions" @select="onExport">
          <button type="button" class="dr__tool-btn" aria-label="导出">
            <icon-download :size="16" />
          </button>
        </n-dropdown>
      </div>
    </div>
    <!-- 截断提示（PRD 5.1.4.3）：命中超过 100 行时常驻，不可关闭 -->
    <div v-if="isTruncated" class="dr__warn" role="note">
      ⚠ 仅展示前 {{ MAX_FRONTEND }} 行数据（按默认排序截取），共查询到 {{ totalRows }} 行
    </div>
    <!-- 视图区 -->
    <div class="dr__view">
      <template v-if="view === 'table'">
        <result-table
          ref="tableRef"
          :data="data"
          :rows="pagedRows"
          quotable
          :row-offset="(page - 1) * PAGE_SIZE"
          :total-rows="matchedRows"
          @quote="emit('quote', $event)"
          @feedback="emit('feedback', $event)"
        />
        <div class="dr__table-foot">
          <span class="dr__table-total">
            共 {{ matchedRows }} 行<template v-if="overLimit"> · 已展示前 {{ MAX_FRONTEND }} 行</template> · 第 {{ page }}/{{ totalPages }} 页
          </span>
          <table-pager v-model="page" :total-pages="totalPages" />
        </div>
      </template>
      <template v-else>
        <chart-view ref="chartViewRef" :data="chartData" :view="view" />
        <p v-if="isTruncated" class="dr__chart-note">
          图表仅展示前 {{ CHART_TOP_N }} 条（当前结果共 {{ totalRows }} 条），完整明细请切换「表格」查看
        </p>
      </template>
    </div>
    <!-- 结论摘要 -->
    <p v-if="data.summary" class="dr__summary">{{ data.summary }}</p>
    <!-- 明细数据附件（PRD 5.1.3.6）：超过 100 行时在结果下方提供全部明细下载 -->
    <div v-if="matchedRows > MAX_FRONTEND" class="dr__attach">
      <span class="dr__attach-name">明细数据.xlsx（共 {{ matchedRows }} 行）</span>
      <button type="button" class="dr__attach-btn" @click="onExportDetail">
        <icon-download :size="14" />下载
      </button>
    </div>
  </section>
</template>
<style lang="less">
@import './ads-tokens.less';
</style>
<style scoped lang="less">
.dr {
  position: relative;
  box-sizing: border-box;
  width: 100%;
  padding: 16px;
  background: var(--ads-bg-white);
  border: 1px solid var(--ads-border-2);
  border-radius: var(--ads-radius-card);
  box-shadow: var(--ads-shadow-1);
}

.dr__head--quote {
  padding-right: 150px;
}
.dr__quote {
  position: absolute;
  top: 12px;
  right: 16px;
  z-index: 3;
  display: flex;
  align-items: center;
  gap: 4px;
}
.dr__quote-btn,
.dr__quote-rate {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  height: 28px;
  padding: 0;
  font-size: 13px;
  color: var(--ads-text-1);
  background: var(--ads-bg-white);
  border: 1px solid var(--ads-border-2);
  border-radius: var(--ads-radius-base);
  cursor: pointer;
  &:hover {
    background: var(--ads-fill-2);
  }
}
.dr__quote-btn {
  padding: 0 10px;
}
.dr__quote-rate {
  width: 28px;
  color: var(--ads-text-2);
  &--like {
    color: var(--ads-primary);
  }
  &--dislike {
    color: var(--ads-fill-3);
  }
}
// 截断黄条
.dr__warn {
  margin-top: 8px;
  padding: 6px 12px;
  font-size: 12px;
  color: @gtm-warning-text;
  background: @gtm-warning-bg;
  border-radius: var(--ads-radius-base);
}
.dr__chart-note {
  margin: 8px 0 0;
  font-size: 12px;
  color: var(--ads-text-3);
  text-align: center;
}
.dr__attach {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 12px;
  padding: 8px 12px;
  background: var(--ads-fill-1);
  border-radius: var(--ads-radius-base);
}
.dr__attach-name {
  font-size: 13px;
  color: var(--ads-text-1);
}
.dr__attach-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 0;
  font-size: 13px;
  color: var(--ads-primary);
  background: none;
  border: none;
  cursor: pointer;
}
.dr__title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--ads-text-1);
}

.dr__meta {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 4px;
  font-size: 12px;
  color: var(--ads-text-3);
}
.dr__meta-dot {
  color: var(--ads-border-3);
}

.dr__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin: 12px 0;
}

.dr__search {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1;
  min-width: 0;

  .dr__search-input {
    max-width: 240px;
  }
}

.dr__count {
  font-size: 12px;
  color: var(--ads-text-3);
  white-space: nowrap;
}

.dr__tools {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}

.dr__pop {
  position: relative;
}

.dr__tool-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  color: var(--ads-text-2);
  background: none;
  border: none;
  border-radius: 50%; // icon 按钮 hover 底色圆形（全站统一）
  cursor: pointer;
  transition: background 0.15s, color 0.15s;

  &:hover {
    background: var(--ads-fill-2);
    color: var(--ads-text-1);
  }

  &--active {
    background: var(--ads-primary-bg);
    color: var(--ads-primary);
  }
}

/* 筛选 / 排序 浮层面板 */
.dr__panel {
  position: absolute;
  top: 36px;
  right: 0;
  z-index: 20;
  width: 320px;
  padding: 12px;
  background: var(--ads-bg-white);
  border: 1px solid var(--ads-border-2);
  border-radius: var(--ads-radius-card);
  box-shadow: var(--ads-shadow-2);
}

.dr__panel-title {
  margin: 0 0 10px;
  font-size: 13px;
  font-weight: 600;
  color: var(--ads-text-1);
}

.dr__panel-empty {
  font-size: 12px;
  color: var(--ads-text-3);
  padding: 4px 0 8px;
}

.dr__filter-row,
.dr__sort-row {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 8px;
}

.dr__f-col {
  flex: 1.2;
}
.dr__f-op {
  width: 80px;
  flex-shrink: 0;
}
.dr__f-val {
  flex: 1;
}
.dr__s-col {
  flex: 1;
}
.dr__s-dir {
  width: 80px;
  flex-shrink: 0;
}

.dr__sort-idx {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  font-size: 11px;
  color: var(--ads-text-3);
  background: var(--ads-fill-2);
  border-radius: 50%;
}

.dr__row-del {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  flex-shrink: 0;
  color: var(--ads-text-3);
  background: none;
  border: none;
  border-radius: 50%;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;

  &:hover {
    color: var(--ads-text-1);
    background: var(--ads-fill-2);
  }
}

.dr__panel-add {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 0;
  font-size: 13px;
  color: var(--ads-primary);
  background: none;
  border: none;
  cursor: pointer;

  &:hover {
    color: var(--ads-primary-hover);
  }
}

.dr__panel-foot {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid var(--ads-border-1);

}

/* 类型切换菜单 */
.dr__menu {
  position: absolute;
  top: 36px;
  right: 0;
  z-index: 20;
  width: 140px;
  max-height: 200px;
  overflow-y: auto;
  margin: 0;
  padding: 6px;
  list-style: none;
  background: var(--ads-bg-white);
  border: 1px solid var(--ads-border-2);
  border-radius: var(--ads-radius-card);
  box-shadow: var(--ads-shadow-2);

  &::-webkit-scrollbar {
    width: 6px;
  }
  &::-webkit-scrollbar-thumb {
    background: var(--ads-fill-4, @gtm-border-3);
    border-radius: 99px;
  }
}

.dr__menu-item {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 36px;
  padding: 0 10px;
  border-radius: var(--ads-radius-base);
  font-size: 14px;
  color: var(--ads-text-1);
  cursor: pointer;

  &:hover {
    background: var(--ads-fill-2);
  }
  &--active {
    color: var(--ads-primary);
    background: var(--ads-primary-bg);
  }
}

.dr__menu-icon {
  display: inline-flex;
  flex-shrink: 0;
  color: inherit;
}

.dr__menu-label {
  flex: 1;
  white-space: nowrap;
}

/* 视图区 */
.dr__view {
  width: 100%;
  margin-top: 4px;
}

.dr__table-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 12px;
  flex-wrap: wrap;
}

.dr__table-total {
  font-size: 12px;
  color: var(--ads-text-3);
}

.dr__summary {
  margin: 12px 0 0;
  font-size: 13px;
  line-height: 22px;
  color: var(--ads-text-2);
}
</style>


