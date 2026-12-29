<template>
  <div :class="$style.page">
    <gtm-sub-bar
      :period="PLACEHOLDER_PERIOD"
      :custom-text="dateText"
      :filter-count="filterCount"
      @period-click="dateVisible = true"
      @filter="filterVisible = true"
    />
    <gtm-option-wheel-sheet
      v-model:show="dateVisible"
      title="上市时间"
      :options="DATE_OPTIONS"
      :model-value="launch.filter.value.dateRange"
      @confirm="handleDate"
    />
    <div :class="$style.scroll">
      <van-pull-refresh v-model="refreshing" @refresh="handleRefresh">
        <div :class="$style.body">
          <gtm-ai-summary
            v-if="SHOW_AI_SUMMARY"
            title="AI总结与建议"
            :summary="launch.summary.data.value"
            :loading="launch.summary.loading.value"
            :error="launch.summary.error.value"
            @regenerate="launch.regenerateSummary"
            action-title="GTM决策"
            @ask="askAi"
          />
          <!-- 竞品上新明细 -->
          <gtm-section title="竞品上新明细" :desc="`共 ${launch.list.data.value?.total ?? 0} 款新品`">
            <!-- 导出明细（所选筛选范围内全部明细，CSV） -->
            <template #extra>
              <gtm-export-button
                :disabled="!launch.list.data.value?.total"
                :loading="exportingDetail"
                @click="handleExportDetail"
              />
            </template>
            <gtm-state
              :loading="launch.list.loading.value"
              :error="launch.list.error.value"
              :empty="!launch.list.data.value?.list.length"
              @retry="launch.loadAll"
            >
              <!-- 明细表格：点击行弹出操作菜单（竞品百科 / AI追问） -->
              <gtm-table
                :columns="columns"
                :rows="launch.list.data.value?.list || []"
                :row-key="getRowKey"
                :sticky-first="false"
                clickable
                @row-click="openActions"
              >
                <template #specs="{ row }">{{ row.specs.slice(0, 3).join(' · ') || '--' }}</template>
                <template #firstPrice="{ row }">{{ formatPrice(row.firstPrice) }}</template>
                <template #impactLevel="{ row }">
                  <span :class="[$style.impact, $style[row.impactLevel]]">{{ IMPACT_TEXT[row.impactLevel] }}</span>
                </template>
              </gtm-table>
            </gtm-state>
            <gtm-pager
              v-if="launch.list.data.value?.total"
              :page="launch.pageNum.value"
              :page-size="launch.pageSize.value"
              :total="launch.list.data.value.total"
              @change="launch.changePage"
            />
          </gtm-section>
          <gtm-data-source :info="launch.dataSource.data.value" :period-label="periodLabel" />
        </div>
      </van-pull-refresh>
    </div>
    <gtm-export-sheet
      v-if="SHOW_EXPORT"
      v-model:show="exportVisible"
      module-name="竞品上新提醒"
      module-key="launch"
      :filter="{ ...launch.submitted.value }"
    />
    <gtm-filter-sheet
      v-model:show="filterVisible"
      :value="filterDraft"
      :build-sections="buildSections"
      @confirm="handleFilter"
      @reset="handleReset"
    />
    <van-action-sheet
      v-model:show="actionVisible"
      :actions="actions"
      cancel-text="取消"
      close-on-click-action
      @select="handleSelect"
    />
  </div>
</template>
<script setup lang="ts">
/*
 * @Description: 移动端竞品上新提醒（V1.1）：日期快捷项 + 筛选（品类 / 细分 / 渠道 / 品牌）→ AI 总结 → 上新卡片 → 竞品百科
 */
import { computed, onActivated, onMounted, ref } from 'vue';
import dayjs from 'dayjs';
import { useRouter } from 'vue-router';
import { showToast } from 'vant';
import type { ActionSheetAction } from 'vant';
import { getLaunchBrandOptions, getLaunchListApi } from '@chatbi/shared/api/gtm';
import { useLaunch } from '@chatbi/shared/composables/gtm/use-launch';
import {
  ALL_VALUE,
  CATEGORY_TREE,
  EXPORT_MAX_ROWS,
  GTM_ROUTES,
  GTM_TIPS,
  SHOW_AI_SUMMARY,
  SHOW_EXPORT,
} from '@chatbi/shared/constants/gtm';
import { checkExportRows, downloadCsvRows } from '@chatbi/shared/utils/gtm-data/export';
import { buildLaunchDetailTable } from '@chatbi/shared/utils/gtm-data/launch-detail';
import { useGtmStore } from '@chatbi/shared/store/modules/gtm';
import { formatPrice } from '@chatbi/shared/utils/gtm-format';
import type { IPeriodValue } from '@chatbi/shared/types/gtm';
import type { ILaunchRow, LaunchDateRange, LaunchImpactLevel } from '@chatbi/shared/types/gtm-pages';
import GtmAiSummary from '@/components/gtm/gtm-ai-summary.vue';
import GtmDataSource from '@/components/gtm/gtm-data-source.vue';
import GtmExportButton from '@/components/gtm/gtm-export-button.vue';
import GtmExportSheet from '@/components/gtm/gtm-export-sheet.vue';
import GtmFilterSheet from '@/components/gtm/gtm-filter-sheet.vue';
import GtmOptionWheelSheet from '@/components/gtm/gtm-option-wheel-sheet.vue';
import GtmSubBar from '@/components/gtm/gtm-sub-bar.vue';
import GtmPager from '@/components/gtm/gtm-pager.vue';
import GtmSection from '@/components/gtm/gtm-section.vue';
import GtmTable from '@/components/gtm/gtm-table.vue';
import GtmState from '@/components/gtm/gtm-state.vue';
import type { FilterDraft, IFilterSection, IMobileColumn } from '@/components/gtm/types';
import { useGtmAsk } from '@/composables/use-gtm-ask';
import { useGtmPageActions } from '@/composables/use-gtm-page-actions';
defineOptions({ name: 'GtmLaunch' });
useGtmPageActions({
  refresh: () => handleRefresh(),
  // 竞品上新导出报告（顶栏下载图标，与重点产品表现一致）
  export: SHOW_EXPORT ? () => { exportVisible.value = true; } : undefined,
});
// 导出报告弹窗
const exportVisible = ref(false);
// 明细导出中
const exportingDetail = ref(false);
// 移动端上市时间选项（不含自定义区间）
const DATE_OPTIONS: { label: string; value: LaunchDateRange }[] = [
  { label: '今日', value: 'today' },
  { label: '昨日', value: 'yesterday' },
  { label: '近7天', value: '7d' },
  { label: '近30天', value: '30d' },
];
// 周期胶囊文案由本页提供，子组件的周期值仅占位
const PLACEHOLDER_PERIOD: IPeriodValue = { type: 'today', range: null };
const IMPACT_TEXT: Record<LaunchImpactLevel, string> = { high: '高影响', medium: '中影响', low: '低影响' };
const gtmStore = useGtmStore();
const { askAi } = useGtmAsk();
const launch = useLaunch(gtmStore.defaultCategory);
const refreshing = ref(false);
const filterVisible = ref(false);
const router = useRouter();
const currentRow = ref<ILaunchRow | null>(null);
// 操作菜单（点击表格行弹出）
const actionVisible = ref(false);
const actions: (ActionSheetAction & { key: 'detail' | 'ask' })[] = [
  { name: '竞品百科', key: 'detail' },
  { name: 'AI追问', key: 'ask' },
];
// 表格列（PRD V1.1）：品牌 → 型号 → 渠道 → 核心规格 → 上市日期 → 首发价 → 对我品影响
const columns: IMobileColumn[] = [
  { key: 'brand', title: '品牌', width: 80 },
  { key: 'model', title: '型号', width: 140 },
  { key: 'channel', title: '渠道', width: 80 },
  { key: 'specs', title: '核心规格', width: 180 },
  { key: 'launchDate', title: '上市日期', width: 110 },
  { key: 'firstPrice', title: '首发价', width: 100 },
  { key: 'impactLevel', title: '对我品影响', width: 100 },
];
/**
 * 行 key
 * @param {ILaunchRow} row 行
 * @returns {string} key
 */
function getRowKey(row: ILaunchRow): string {
  return row.id;
}
/**
 * 点击行：打开操作菜单
 * @param {ILaunchRow} row 竞品
 */
function openActions(row: ILaunchRow): void {
  currentRow.value = row;
  actionVisible.value = true;
}
/**
 * 选择菜单项
 * @param {{ key: 'detail' | 'ask' }} action 菜单项
 */
function handleSelect(action: { key?: 'detail' | 'ask' }): void {
  const row = currentRow.value;
  if (!row) {
    return;
  }
  if (action.key === 'detail') {
    router.push({ name: GTM_ROUTES.launchDetail, query: { id: row.id } });
  } else {
    handleAskRow(row);
  }
}
// 是否首次进入（keep-alive 激活时跳过重复加载）
let isFirstEnter = true;
// 上市时间选择弹窗
const dateVisible = ref(false);
// 胶囊文案（PC 端设置过自定义区间时显示「自定义」）
const dateText = computed(() => DATE_OPTIONS.find((item) => item.value === launch.filter.value.dateRange)?.label ?? '自定义');
// 统计周期
const periodLabel = computed(() => DATE_OPTIONS.find((item) => item.value === launch.submitted.value.dateRange)?.label ?? '自定义');
// 已提交筛选对应的草稿
const filterDraft = computed<FilterDraft>(() => {
  const { category, subCategories, channels, brands } = launch.submitted.value;
  return { category, subCategories: [...subCategories], brands: [...brands], channels: [...channels] };
});
// 与默认值不同的筛选项数量
const filterCount = computed(() => {
  const value = launch.submitted.value;
  return [
    value.category !== ALL_VALUE && value.category !== gtmStore.defaultCategory,
    value.subCategories.length > 0,
    value.channels.length > 0,
    value.brands.length > 0,
  ].filter(Boolean).length;
});
onMounted(() => launch.query());
onActivated(() => {
  if (isFirstEnter) {
    isFirstEnter = false;
    return;
  }
  launch.loadAll();
});
/**
 * 按草稿计算筛选分组（品类 → 细分 / 品牌联动）
 * @param {FilterDraft} draft 草稿
 * @returns {IFilterSection[]} 分组
 */
function buildSections(draft: FilterDraft): IFilterSection[] {
  const category = String(draft.category || ALL_VALUE);
  const nodes = category === ALL_VALUE ? CATEGORY_TREE : CATEGORY_TREE.filter((item) => item.value === category);
  return [
    {
      key: 'category',
      title: '品类',
      options: [{ label: '全部品类', value: ALL_VALUE }, ...CATEGORY_TREE.map((item) => ({ label: item.label, value: item.value }))],
      resets: { subCategories: [], brands: [] },
    },
    {
      key: 'subCategories',
      title: '品类细分',
      multiple: true,
      options: nodes.flatMap((item) => item.children).map((name) => ({ label: name, value: name })),
    },
    // PRD V1.1：品牌在渠道之前，渠道改为多选
    {
      key: 'brands',
      title: '品牌',
      multiple: true,
      options: getLaunchBrandOptions(category).map((name) => ({ label: name, value: name })),
    },
    {
      key: 'channels',
      title: '渠道',
      multiple: true,
      options: ['京东', '天猫', '抖音', '拼多多'].map((name) => ({ label: name, value: name })),
    },
  ];
}
/**
 * 选择上市时间并查询
 * @param {string} value 上市时间
 */
function handleDate(value: string): void {
  const dateRange = DATE_OPTIONS.find((item) => item.value === value)?.value;
  if (!dateRange) {
    return;
  }
  launch.filter.value = { ...launch.submitted.value, dateRange, customRange: null };
  launch.query();
}
/**
 * 应用筛选并查询
 * @param {FilterDraft} draft 草稿
 */
function handleFilter(draft: FilterDraft): void {
  launch.filter.value = {
    ...launch.submitted.value,
    category: String(draft.category),
    subCategories: Array.isArray(draft.subCategories) ? [...draft.subCategories] : [],
    channels: Array.isArray(draft.channels) ? [...draft.channels] : [],
    brands: Array.isArray(draft.brands) ? [...draft.brands] : [],
  };
  launch.query();
}
/**
 * 重置筛选
 */
function handleReset(): void {
  filterVisible.value = false;
  launch.reset();
}
/**
 * 导出竞品上新明细：按已提交筛选拉取全部明细，列与 PC 端一致
 * @returns {Promise<void>} 完成
 */
async function handleExportDetail(): Promise<void> {
  if (exportingDetail.value) {
    return;
  }
  exportingDetail.value = true;
  try {
    const { list, total } = await getLaunchListApi(launch.submitted.value, 1, EXPORT_MAX_ROWS);
    // 无数据不生成文件；超过单次导出上限提示缩小范围（PRD 5.1.4.4）
    const tip = checkExportRows(total ?? list.length);
    if (tip) {
      showToast(tip);
      return;
    }
    const { headers, rows } = buildLaunchDetailTable(list);
    downloadCsvRows(`竞品上新提醒-明细-${dayjs().format('YYYYMMDD')}.csv`, headers, rows);
    showToast(`已导出 ${list.length} 条明细`);
  } catch (error) {
    showToast(GTM_TIPS.exportFailed);
  } finally {
    exportingDetail.value = false;
  }
}
/**
 * 下拉刷新：保留已提交筛选
 * @returns {Promise<void>} 完成
 */
async function handleRefresh(): Promise<void> {
  await launch.loadAll();
  refreshing.value = false;
  if (launch.list.error.value) {
    showToast(GTM_TIPS.loadFailed);
  }
}
/**
 * 打开竞品百科
 * @param {ILaunchRow} row 竞品
 */

/**
 * 竞品百科 AI 追问
 * @param {ILaunchRow} row 竞品
 */
function handleAskRow(row: ILaunchRow): void {
  askAi(`请分析 ${row.brand} ${row.model} 这款竞品新品对我品的影响，包括销量冲击、价格带竞争和差异化建议`);
}
</script>
<style module lang="less">

.page {
  display: flex;
  flex-direction: column;
  height: 100%;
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
.impact {
  flex-shrink: 0;
  padding: 0 6px;
  font-size: 11px;
  line-height: 18px;
  border-radius: @gtm-radius-4;
}
.high {
  color: @gtm-danger;
  background: @gtm-danger-bg;
}
.medium {
  color: @gtm-warning;
  background: @gtm-warning-bg;
}
.low {
  color: @gtm-text-3;
  background: @gtm-fill-2;
}
</style>
