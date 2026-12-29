<template>
  <section id="patterns">
    <h2 :class="$style.h2">页面模式</h2>
    <demo-block id="pattern-list-query" title="列表查询页" path="views/gtm/price-inspection/*（样本）" desc="标题栏 → 筛选区 → 表格区块（统计 + 导出 + 状态 + 分页）→ 数据说明。下面是用真实组件和模拟数据搭的可交互示例：改筛选不会立刻刷新，点「查询」后才提交；查询回到第 1 页。" doc="../patterns/list-query-page">
      <div :class="$style.wrap">
        <div :class="$style.ctrl">
          <span :class="$style.ctrlLabel">数据区状态</span>
          <n-radio-group v-model:value="mode" size="small">
            <n-radio-button v-for="m in modes" :key="m.value" :value="m.value">{{ m.label }}</n-radio-button>
          </n-radio-group>
        </div>
        <div :class="$style.debug">
          <span>草稿筛选：{{ describe(filter) }}</span>
          <span>已提交筛选：{{ describe(submitted) }}</span>
        </div>
        <div :class="$style.frame">
          <gtm-page title="我品价格巡检（示例）" desc="按渠道巡检我品成交价格，AI智能识别违规风险">
            <template #actions>
              <gtm-refresh-button :loading="refreshing" @refresh="handleRefresh" />
              <n-button @click="message.info('导出报告')">导出报告</n-button>
            </template>
            <gtm-filter-bar :period="filter.period" :loading="refreshing" @reset="handleReset" @query="handleQuery">
              <gtm-period-select v-model="filter.period" />
              <gtm-multi-select v-model="filter.channels" :options="channelOptions" all-label="全渠道" aria-label="渠道" />
              <gtm-multi-select v-model="filter.levels" :options="levelOptions" all-label="全部预警等级" aria-label="预警等级" />
            </gtm-filter-bar>
            <gtm-section title="巡检明细" marked>
              <template #extra>
                <span :class="$style.stat">
                  <gtm-level-tag level="serious" :count="count('serious')" />
                  <gtm-level-tag level="urgent" :count="count('urgent')" />
                  <gtm-level-tag level="normal" :count="count('normal')" />
                </span>
                <n-button :disabled="!matched.length" @click="message.info('导出明细')">导出明细</n-button>
              </template>
              <gtm-state :loading="stateLoading" :error="stateError" :empty="!pageRows.length" @retry="mode = 'normal'">
                <n-data-table :columns="columns" :data="pageRows" :row-key="(r: IRow) => r.id" :single-line="true" :scroll-x="900" size="small" />
              </gtm-state>
              <div v-if="matched.length" :class="$style.pager">
                <n-pagination
                  v-model:page="pageNum"
                  v-model:page-size="pageSize"
                  :item-count="matched.length"
                  :page-sizes="PAGE_SIZES"
                  show-size-picker
                  show-quick-jumper
                  @update:page-size="pageNum = 1"
                >
                  <template #prefix>共 {{ matched.length }} 条</template>
                </n-pagination>
              </div>
            </gtm-section>
            <gtm-data-source :info="info" period-label="近 7 天" />
          </gtm-page>
        </div>
      </div>
    </demo-block>
  </section>
</template>
<script setup lang="ts">
/*
 * @Description: 画廊 · 页面模式：可交互的「列表查询页」示例（筛选草稿 / 已提交分离、状态切换、分页）
 */
import { computed, h, ref } from 'vue';
import { NButton, NDataTable, NPagination, NRadioButton, NRadioGroup, useMessage } from 'naive-ui';
import type { DataTableColumns } from 'naive-ui';
import { PAGE_SIZES } from '@chatbi/shared/constants/gtm';
import type { IDataSourceInfo, IOption, IPeriodValue, ProcessStatus, WarnLevel } from '@chatbi/shared/types/gtm';
import GtmDataSource from '@/components/gtm/gtm-data-source.vue';
import GtmFilterBar from '@/components/gtm/gtm-filter-bar.vue';
import GtmLevelTag from '@/components/gtm/gtm-level-tag.vue';
import GtmMultiSelect from '@/components/gtm/gtm-multi-select.vue';
import GtmPage from '@/components/gtm/gtm-page.vue';
import GtmPeriodSelect from '@/components/gtm/gtm-period-select.vue';
import GtmProcessTag from '@/components/gtm/gtm-process-tag.vue';
import GtmRefreshButton from '@/components/gtm/gtm-refresh-button.vue';
import GtmRowActions from '@/components/gtm/gtm-row-actions.vue';
import GtmSection from '@/components/gtm/gtm-section.vue';
import GtmSorterIcon from '@/components/gtm/gtm-sorter-icon.vue';
import GtmState from '@/components/gtm/gtm-state.vue';
import GtmTrendValue from '@/components/gtm/gtm-trend-value.vue';
import DemoBlock from './demo-block.vue';
interface IRow {
  id: string;
  model: string;
  channel: string;
  level: WarnLevel;
  status: ProcessStatus;
  price: number;
  gap: number;
}
interface IFilter {
  period: IPeriodValue;
  channels: string[];
  levels: string[];
}
const message = useMessage();
const CHANNELS = ['京东', '天猫', '抖音', '拼多多'];
const LEVELS: WarnLevel[] = ['serious', 'urgent', 'normal', 'ok'];
const LEVEL_LABEL: Record<WarnLevel, string> = { serious: '严重', urgent: '紧急', normal: '一般', ok: '正常' };
const STATUSES: ProcessStatus[] = ['pending', 'processing', 'processed', 'ignored'];
// 模拟 40 行数据
const allRows: IRow[] = Array.from({ length: 40 }, (_, i) => ({
  id: `r${i}`,
  model: `Hisense ${55 + (i % 5) * 10}E8N`,
  channel: CHANNELS[i % CHANNELS.length],
  level: LEVELS[(i * 3) % LEVELS.length],
  status: STATUSES[(i * 7) % STATUSES.length],
  price: 3000 + ((i * 377) % 6000),
  gap: Number((((i * 13) % 17) - 8).toFixed(1)),
}));
const channelOptions: IOption[] = CHANNELS.map((v) => ({ label: v, value: v }));
const levelOptions: IOption[] = LEVELS.map((v) => ({ label: LEVEL_LABEL[v], value: v }));
const info: IDataSourceInfo = { sources: '奥维云网 / 电商平台', updateFrequency: '每日更新', syncTime: Date.now() };
/**
 * 创建默认筛选
 * @returns {IFilter} 筛选
 */
function createFilter(): IFilter {
  return { period: { type: 'last7', range: null }, channels: [], levels: [] };
}
/**
 * 复制筛选
 * @param {IFilter} f 筛选
 * @returns {IFilter} 副本
 */
function cloneFilter(f: IFilter): IFilter {
  return { period: { ...f.period }, channels: [...f.channels], levels: [...f.levels] };
}
/**
 * 筛选的可读描述
 * @param {IFilter} f 筛选
 * @returns {string} 描述
 */
function describe(f: IFilter): string {
  const ch = f.channels.length ? f.channels.join('、') : '全渠道';
  const lv = f.levels.length ? f.levels.map((l) => LEVEL_LABEL[l as WarnLevel]).join('、') : '全部等级';
  return `${ch} / ${lv}`;
}
// 草稿筛选（控件当前值）与已提交筛选（真正驱动数据）
const filter = ref<IFilter>(createFilter());
const submitted = ref<IFilter>(cloneFilter(filter.value));
const pageNum = ref(1);
const pageSize = ref(PAGE_SIZES[0]);
const refreshing = ref(false);
const modes = [
  { label: '正常', value: 'normal' },
  { label: '加载中', value: 'loading' },
  { label: '失败', value: 'error' },
];
const mode = ref<'normal' | 'loading' | 'error'>('normal');
const stateLoading = computed(() => refreshing.value || mode.value === 'loading');
const stateError = computed(() => (mode.value === 'error' ? 'mock' : ''));
// 只读已提交筛选
const matched = computed(() =>
  allRows.filter(
    (r) =>
      (!submitted.value.channels.length || submitted.value.channels.includes(r.channel)) &&
      (!submitted.value.levels.length || submitted.value.levels.includes(r.level)),
  ),
);
const pageRows = computed(() => matched.value.slice((pageNum.value - 1) * pageSize.value, pageNum.value * pageSize.value));
/**
 * 统计某等级条数
 * @param {WarnLevel} level 等级
 * @returns {number} 条数
 */
function count(level: WarnLevel): number {
  return matched.value.filter((r) => r.level === level).length;
}
/**
 * 模拟请求耗时的 run 包装（对应页面里的 run()）
 * @param {() => void} task 任务
 * @returns {Promise<void>} 完成
 */
async function run(task: () => void): Promise<void> {
  refreshing.value = true;
  await new Promise((resolve) => {
    setTimeout(resolve, 500);
  });
  task();
  refreshing.value = false;
}
/**
 * 查询：提交草稿并回到第一页
 */
function handleQuery(): void {
  run(() => {
    submitted.value = cloneFilter(filter.value);
    pageNum.value = 1;
  });
}
/**
 * 重置：恢复默认并立即查询
 */
function handleReset(): void {
  filter.value = createFilter();
  handleQuery();
}
/**
 * 刷新：保留已提交筛选与页码
 */
function handleRefresh(): void {
  run(() => undefined);
}
/**
 * 排序图标渲染
 * @param {{ order: 'ascend' | 'descend' | false }} param0 排序状态
 * @returns {ReturnType<typeof h>} 图标
 */
function renderSorterIcon({ order }: { order: 'ascend' | 'descend' | false }): ReturnType<typeof h> {
  return h(GtmSorterIcon, { order });
}
const columns: DataTableColumns<IRow> = [
  { title: '型号', key: 'model', width: 150, fixed: 'left' },
  { title: '渠道', key: 'channel', width: 90 },
  { title: '预警等级', key: 'level', width: 110, render: (r) => h(GtmLevelTag, { level: r.level }) },
  { title: '成交价（元）', key: 'price', width: 130, align: 'right', sorter: (a, b) => a.price - b.price, renderSorterIcon, render: (r) => r.price.toLocaleString() },
  {
    title: '价差',
    key: 'gap',
    width: 100,
    align: 'right',
    sorter: (a, b) => a.gap - b.gap,
    renderSorterIcon,
    render: (r) => h(GtmTrendValue, { value: r.gap, text: `${r.gap > 0 ? '+' : ''}${r.gap.toFixed(1)}%` }),
  },
  { title: '处理状态', key: 'status', width: 110, render: (r) => h(GtmProcessTag, { status: r.status }) },
  {
    title: '操作',
    key: 'actions',
    width: 180,
    fixed: 'right',
    render: (r) =>
      h(GtmRowActions, {
        status: r.status,
        onDetail: () => message.info(`详情：${r.model}`),
        onProcess: () => message.info(`处理：${r.model}`),
        onIgnore: () => message.info(`忽略：${r.model}`),
      }),
  },
];
</script>
<style module lang="less">
.h2 {
  margin: 32px 0 16px;
  font-size: @gtm-font-20;
  font-weight: 600;
  color: @gtm-text-1;
}
.wrap {
  width: 100%;
}
.ctrl {
  display: flex;
  gap: 12px;
  align-items: center;
  margin-bottom: 8px;
}
.ctrlLabel {
  font-size: @gtm-font-12;
  color: @gtm-text-3;
}
.debug {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 24px;
  padding: 8px 12px;
  margin-bottom: 12px;
  font-size: @gtm-font-12;
  color: @gtm-text-2;
  background: @gtm-fill-1;
  border-radius: @gtm-radius-4;
}
// 示例页固定高度，页面自身为滚动容器
.frame {
  height: 1040px;
  overflow: hidden;
  border: 1px solid @gtm-border-2;
  border-radius: @gtm-radius-8;
}
.stat {
  display: inline-flex;
  gap: 8px;
}
.pager {
  display: flex;
  justify-content: flex-end;
}
</style>
