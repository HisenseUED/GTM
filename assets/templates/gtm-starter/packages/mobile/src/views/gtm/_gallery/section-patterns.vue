<template>
  <section id="patterns">
    <h2 :class="$style.h2">页面模式</h2>
    <demo-block
      id="pattern-list-query"
      title="列表查询页"
      path="views/gtm/price-inspection/*（样本）"
      desc="固定筛选条 → 滚动区（明细区块：统计 + 导出图标 + 表格 + 分页 → 数据说明）。下面是真实组件 + 模拟数据的可交互示例：在筛选弹窗里改条件，点「确定」才提交并回到第 1 页；点行有操作菜单；可切换数据区状态。"
      doc="patterns/list-query-page"
    >
      <demo-cell label="数据区状态">
        <div :class="$style.seg" role="radiogroup">
          <button
            v-for="m in modes"
            :key="m.value"
            type="button"
            role="radio"
            :aria-checked="mode === m.value"
            :class="[$style.segItem, mode === m.value && $style.segActive]"
            @click="mode = m.value"
          >
            {{ m.label }}
          </button>
        </div>
      </demo-cell>
      <demo-cell label="筛选草稿 / 已提交（只有已提交驱动数据）">
        <p :class="$style.debug">草稿：{{ describe(draft) }}<br />已提交：{{ describe(submitted) }}</p>
      </demo-cell>
      <div :class="$style.frame">
        <gtm-sub-bar :period="period" :filter-count="submitted.channels.length ? 1 : 0" @update:period="period = $event; refresh()" @filter="filterShow = true" />
        <div :class="$style.scroll">
          <div :class="$style.body">
            <gtm-section title="我品价格巡检明细">
              <template #extra><gtm-export-button :disabled="!matched.length" :loading="refreshing" @click="toast('导出明细')" /></template>
              <div :class="$style.stat">
                <span v-for="s in stats" :key="s.level" :class="[$style.statTag, $style[s.level]]">{{ s.text }} {{ s.count }}</span>
              </div>
              <gtm-state :loading="stateLoading" :error="stateError" :empty="!matched.length" @retry="mode = 'normal'">
                <gtm-table :columns="columns" :rows="pagedRows" :row-key="(r: IRow) => r.id" clickable :sticky-first="false" @row-click="openAction">
                  <template #level="{ row }"><gtm-tags kind="level" :level="row.level" /></template>
                  <template #status="{ row }"><gtm-tags kind="status" :status="row.status" /></template>
                </gtm-table>
                <gtm-pager v-if="matched.length > PAGE_SIZE" :page="page" :page-size="PAGE_SIZE" :total="matched.length" @change="page = $event" />
              </gtm-state>
            </gtm-section>
            <gtm-data-source :info="info" period-label="近 7 天" />
          </div>
        </div>
      </div>
    </demo-block>

    <gtm-filter-sheet v-model:show="filterShow" :value="draftValue" :build-sections="buildSections" @change="onDraftChange" @confirm="onConfirm" @reset="onReset" />
    <van-action-sheet v-model:show="actionShow" :actions="actions" cancel-text="取消" close-on-click-action @select="toast(`${$event.name}：${activeRow?.model}`)" />
  </section>
</template>
<script setup lang="ts">
/*
 * @Description: 移动端画廊 · 页面模式：可交互的「列表查询页」示例（筛选草稿 / 已提交分离、状态切换、分页、行操作）
 */
import { computed, ref } from 'vue';
import { showToast } from 'vant';
import type { ActionSheetAction } from 'vant';
import type { IDataSourceInfo, IPeriodValue, ProcessStatus, WarnLevel } from '@chatbi/shared/types/gtm';
import GtmDataSource from '@/components/gtm/gtm-data-source.vue';
import GtmExportButton from '@/components/gtm/gtm-export-button.vue';
import GtmFilterSheet from '@/components/gtm/gtm-filter-sheet.vue';
import GtmPager from '@/components/gtm/gtm-pager.vue';
import GtmSection from '@/components/gtm/gtm-section.vue';
import GtmState from '@/components/gtm/gtm-state.vue';
import GtmSubBar from '@/components/gtm/gtm-sub-bar.vue';
import GtmTable from '@/components/gtm/gtm-table.vue';
import GtmTags from '@/components/gtm/gtm-tags.vue';
import type { FilterDraft, IFilterSection, IMobileColumn } from '@/components/gtm/types';
import DemoBlock from './demo-block.vue';
import DemoCell from './demo-cell.vue';

interface IRow {
  id: string;
  model: string;
  channel: string;
  level: WarnLevel;
  status: ProcessStatus;
  price: number;
}
interface IFilter {
  channels: string[];
}

const PAGE_SIZE = 5;
const CHANNELS = ['京东', '天猫', '抖音', '拼多多'];
const LEVELS: WarnLevel[] = ['serious', 'urgent', 'normal', 'ok'];
const STATUSES: ProcessStatus[] = ['pending', 'processing', 'processed', 'ignored'];
const allRows: IRow[] = Array.from({ length: 24 }, (_, i) => ({
  id: `r${i}`,
  model: `Hisense ${55 + (i % 5) * 10}E8N`,
  channel: CHANNELS[i % 4],
  level: LEVELS[(i * 3) % 4],
  status: STATUSES[(i * 7) % 4],
  price: 3000 + i * 377,
}));
const columns: IMobileColumn[] = [
  { key: 'model', title: '型号', width: 130 },
  { key: 'channel', title: '渠道', width: 70 },
  { key: 'price', title: '到手价', width: 80 },
  { key: 'level', title: '预警等级', width: 90 },
  { key: 'status', title: '处理状态', width: 90 },
];
const info: IDataSourceInfo = { sources: '奥维云网 / 电商平台', updateFrequency: '每日更新', syncTime: Date.now() };
const modes: Array<{ label: string; value: 'normal' | 'loading' | 'error' }> = [
  { label: '正常', value: 'normal' },
  { label: '加载中', value: 'loading' },
  { label: '失败', value: 'error' },
];
const mode = ref<'normal' | 'loading' | 'error'>('normal');
const period = ref<IPeriodValue>({ type: 'last7', range: null });
// 草稿（筛选弹窗里的当前值）与已提交（真正驱动数据）
const draft = ref<IFilter>({ channels: [] });
const submitted = ref<IFilter>({ channels: [] });
const draftValue = computed<FilterDraft>(() => ({ channels: [...submitted.value.channels] }));
const filterShow = ref(false);
const page = ref(1);
const refreshing = ref(false);
const stateLoading = computed(() => refreshing.value || mode.value === 'loading');
const stateError = computed(() => (mode.value === 'error' ? 'mock' : ''));
// 只读已提交筛选
const matched = computed(() => allRows.filter((r) => !submitted.value.channels.length || submitted.value.channels.includes(r.channel)));
const pagedRows = computed(() => matched.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE));
const stats = computed(() => [
  { level: 'serious', text: '严重', count: matched.value.filter((r) => r.level === 'serious').length },
  { level: 'urgent', text: '紧急', count: matched.value.filter((r) => r.level === 'urgent').length },
  { level: 'normal', text: '一般', count: matched.value.filter((r) => r.level === 'normal').length },
]);
const actionShow = ref(false);
const activeRow = ref<IRow | null>(null);
const actions: ActionSheetAction[] = [{ name: '详情' }, { name: '处理' }, { name: '忽略', color: 'var(--van-danger-color)' }];

/**
 * 筛选的可读描述
 * @param {IFilter} f 筛选
 * @returns {string} 描述
 */
function describe(f: IFilter): string {
  return f.channels.length ? f.channels.join('、') : '全渠道';
}
/**
 * 按草稿计算筛选分组
 * @returns {IFilterSection[]} 分组
 */
function buildSections(): IFilterSection[] {
  return [{ key: 'channels', title: '渠道', multiple: true, options: CHANNELS.map((v) => ({ label: v, value: v })) }];
}
/**
 * 筛选弹窗里改动：只更新草稿
 * @param {FilterDraft} value 草稿
 */
function onDraftChange(value: FilterDraft): void {
  draft.value = { channels: Array.isArray(value.channels) ? [...value.channels] : [] };
}
/**
 * 模拟请求耗时的刷新（对应页面里的 run()）
 */
function refresh(): void {
  refreshing.value = true;
  setTimeout(() => {
    refreshing.value = false;
  }, 500);
}
/**
 * 确定：提交草稿并回到第一页
 * @param {FilterDraft} value 草稿
 */
function onConfirm(value: FilterDraft): void {
  submitted.value = { channels: Array.isArray(value.channels) ? [...value.channels] : [] };
  draft.value = { ...submitted.value };
  page.value = 1;
  refresh();
}
/**
 * 重置：恢复默认并立即查询
 */
function onReset(): void {
  draft.value = { channels: [] };
  submitted.value = { channels: [] };
  page.value = 1;
  refresh();
}
/**
 * 点击行：打开操作菜单
 * @param {IRow} row 行
 */
function openAction(row: IRow): void {
  activeRow.value = row;
  actionShow.value = true;
}
/**
 * 轻提示演示
 * @param {string} text 文案
 */
function toast(text: string): void {
  showToast(text);
}
</script>
<style module lang="less">
.h2 {
  margin: 24px 0 12px;
  font-size: @gtm-font-20;
  font-weight: 600;
  color: @gtm-text-1;
}
// 分段按钮（演示控件）：灰底胶囊，选中项白底
.seg {
  display: inline-flex;
  padding: 2px;
  background: @gtm-fill-2;
  border-radius: 16px;
}
.segItem {
  padding: 4px 14px;
  font-size: @gtm-font-12;
  line-height: 18px;
  color: @gtm-text-2;
  cursor: pointer;
  background: transparent;
  border: none;
  border-radius: 14px;
}
.segActive {
  font-weight: 500;
  color: @gtm-text-1;
  background: @gtm-white;
}
.debug {
  margin: 0;
  font-size: @gtm-font-12;
  line-height: 20px;
  color: @gtm-text-2;
}
// 示例页固定高度，模拟手机内容区：筛选条固定、内容滚动
.frame {
  display: flex;
  flex-direction: column;
  height: 560px;
  overflow: hidden;
  background: @gtm-fill-1;
  border: 1px solid @gtm-border-2;
  border-radius: @gtm-radius-12;
}
.scroll {
  flex: 1;
  min-height: 0;
  overflow: auto;
}
.body {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 0 12px 12px;
}
// 统计标签：与标题行间距 8（区块 gap 12 + 标题区下内边距 4 = 16，抵消 8）
.stat {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: -8px;
}
.statTag {
  padding: 2px 8px;
  font-size: @gtm-font-12;
  line-height: 20px;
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
</style>
