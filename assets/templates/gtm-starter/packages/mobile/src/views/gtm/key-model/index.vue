<template>
  <div :class="$style.page">
    <!-- 统计周期胶囊（点击选择周 / 月及具体周期）+ 筛选 -->
    <gtm-sub-bar
      :period="DEFAULT_PERIOD"
      :custom-text="periodShortText"
      :filter-count="filterCount"
      @period-click="periodVisible = true"
      @filter="filterVisible = true"
    />
    <!-- 管理重点产品：交互同每日重点工作 -->
    <div :class="$style.manageRow">
      <gtm-add-model-button @click="pickerVisible = true" />
    </div>
    <div :class="$style.scroll">
      <van-pull-refresh v-model="refreshing" @refresh="handleRefresh">
        <div :class="$style.body">
          <gtm-ai-summary
            v-if="SHOW_AI_SUMMARY"
            title="AI智能归因"
            :summary="keyModel.summary.data.value"
            :loading="keyModel.summary.loading.value"
            :error="keyModel.summary.error.value"
            @regenerate="keyModel.regenerateSummary"
            action-title="GTM决策"
            @ask="askAi"
          />
          <gtm-section title="重点产品明细" :desc="`${periodLabel} · 共 ${keyModel.selection.value.length} 款重点产品`">
            <!-- 导出当前明细（CSV），与 PC 端表格右上角“导出”一致 -->
            <template #extra>
              <gtm-export-button :disabled="!allList.length" @click="handleExportDetail" />
            </template>
            <gtm-state
              :loading="keyModel.table.loading.value"
              :error="keyModel.table.error.value"
              :empty="!keyModel.table.data.value?.list.length"
              @retry="keyModel.loadAll"
            >
              <!-- 明细表格：左右滑动查看更多指标，样式与其他明细表一致 -->
              <gtm-table :columns="columns" :rows="pagedList" :row-key="(row) => row.id" :sticky-first="false">
                <template #units="{ row }">{{ formatNumber(row.units) }}</template>
                <template #unitsMoM="{ row }">
                  <span :class="trendClass(row.unitsMoM)">{{ change(row.unitsMoM, '%') }}</span>
                </template>
                <template #amount="{ row }">{{ row.amount.toFixed(1) }}</template>
                <template #amountMoM="{ row }">
                  <span :class="trendClass(row.amountMoM)">{{ change(row.amountMoM, '%') }}</span>
                </template>
                <template #avgPrice="{ row }">{{ formatPrice(row.avgPrice) }}</template>
                <template #avgPriceMoM="{ row }">
                  <span :class="trendClass(row.avgPriceMoM)">{{ change(row.avgPriceMoM, '%') }}</span>
                </template>
                <template #share="{ row }">{{ row.share }}%</template>
                <template #shareChange="{ row }">
                  <span :class="trendClass(row.shareChange)">{{ change(row.shareChange, 'pct') }}</span>
                </template>
                <template #rank="{ row }">第 {{ row.rank }} 名</template>
                <template #rankChange="{ row }">
                  <span :class="trendClass(row.rankChange)">{{ rankText(row.rankChange) }}</span>
                </template>
              </gtm-table>
              <gtm-pager
                v-if="allList.length > PAGE_SIZE"
                :page="pageNum"
                :page-size="PAGE_SIZE"
                :total="allList.length"
                @change="pageNum = $event"
              />
            </gtm-state>
          </gtm-section>
          <gtm-data-source :info="keyModel.dataSource.data.value" :period-label="periodLabel" />
        </div>
      </van-pull-refresh>
    </div>
    <gtm-filter-sheet
      v-model:show="filterVisible"
      :value="filterDraft"
      :build-sections="buildSections"
      @confirm="handleFilter"
      @reset="handleReset"
    />
    <key-model-period-sheet
      v-model:show="periodVisible"
      :mode="keyModel.submitted.value.periodMode"
      :period="keyModel.submitted.value.period"
      @confirm="handlePeriodConfirm"
    />
    <gtm-export-sheet
      v-if="SHOW_EXPORT"
      v-model:show="exportVisible"
      module-name="重点产品表现"
      module-key="keyModel"
      :filter="{ ...keyModel.submitted.value }"
    />
    <gtm-key-product-picker
      v-model:show="pickerVisible"
      :options="keyModel.modelOptions.value"
      :selected="keyModel.selection.value"
      :max="KEY_MODEL_MAX"
      @confirm="handleSaveSelection"
    />
  </div>
</template>
<script setup lang="ts">
/*
 * @Description: 移动端重点产品表现（V1.1）：周 / 月切换 + 筛选（渠道 / 核心分类 / 周期）→ AI 智能归因 → 重点产品卡片 → 管理重点产品
 */
import { computed, onActivated, onMounted, ref, useCssModule } from 'vue';
import dayjs from 'dayjs';
import { showToast } from 'vant';
import {
  KEY_MODEL_CHANNELS,
  KEY_MODEL_MAX,
  KEY_MODEL_CORE_TYPES,
  getKeyModelPeriodOptions,
} from '@chatbi/shared/api/gtm';
import { useKeyModel } from '@chatbi/shared/composables/gtm/use-key-model';
import { EXPORT_EMPTY_TIP, GTM_TIPS, SHOW_AI_SUMMARY, SHOW_EXPORT } from '@chatbi/shared/constants/gtm';
import { checkExportRows, downloadCsvRows } from '@chatbi/shared/utils/gtm-data/export';
import { buildKeyModelDetailTable } from '@chatbi/shared/utils/gtm-data/key-model-detail';
import { formatNumber, formatPrice } from '@chatbi/shared/utils/gtm-format';
import type { IPeriodValue } from '@chatbi/shared/types/gtm';
import type { KeyModelPeriodMode } from '@chatbi/shared/types/gtm-pages';
import GtmAiSummary from '@/components/gtm/gtm-ai-summary.vue';
import GtmDataSource from '@/components/gtm/gtm-data-source.vue';
import GtmExportSheet from '@/components/gtm/gtm-export-sheet.vue';
import GtmExportButton from '@/components/gtm/gtm-export-button.vue';
import GtmKeyProductPicker from '@/components/gtm/gtm-key-product-picker.vue';
import GtmSubBar from '@/components/gtm/gtm-sub-bar.vue';
import GtmFilterSheet from '@/components/gtm/gtm-filter-sheet.vue';
import GtmSection from '@/components/gtm/gtm-section.vue';
import GtmPager from '@/components/gtm/gtm-pager.vue';
import GtmState from '@/components/gtm/gtm-state.vue';
import GtmTable from '@/components/gtm/gtm-table.vue';
import { ALL_VALUE } from '@chatbi/shared/constants/gtm';
import { getCategoryOptions } from '@chatbi/shared/utils/gtm-filter';
import type { FilterDraft, IFilterSection, IMobileColumn } from '@/components/gtm/types';
import { useGtmAsk } from '@/composables/use-gtm-ask';
import { useGtmPageActions } from '@/composables/use-gtm-page-actions';
import KeyModelPeriodSheet from './key-model-period-sheet.vue';
import GtmAddModelButton from '@/components/gtm/gtm-add-model-button.vue';
defineOptions({ name: 'GtmKeyModel' });
const style = useCssModule();
useGtmPageActions({
  refresh: () => handleRefresh(),
  // 重点产品表现导出报告（顶栏下载图标）
  export: SHOW_EXPORT ? () => { exportVisible.value = true; } : undefined,
});
// 导出报告弹窗
const exportVisible = ref(false);
// 周期胶囊文案由本页提供，子组件的周期值仅占位
const DEFAULT_PERIOD: IPeriodValue = { type: 'today', range: null };
const { askAi } = useGtmAsk();
const keyModel = useKeyModel();
const refreshing = ref(false);
const filterVisible = ref(false);
// 管理重点产品弹窗（与每日重点工作共用）
const pickerVisible = ref(false);
// 统计周期选择弹窗
const periodVisible = ref(false);
// 是否首次进入（keep-alive 激活时跳过重复加载）
let isFirstEnter = true;
// 统计周期文案
const periodLabel = computed(() => {
  const { periodMode, period } = keyModel.submitted.value;
  return getKeyModelPeriodOptions(periodMode).find((item) => item.value === period)?.label || '';
});
// 周期胶囊短文案：周为 MM.DD~MM.DD，月为 YYYY年MM月
const periodShortText = computed(() => {
  const { periodMode, period } = keyModel.submitted.value;
  if (periodMode === 'month') {
    return dayjs(period).format('YYYY年MM月');
  }
  const start = dayjs(period);
  return `${start.format('MM.DD')}~${start.add(6, 'day').format('MM.DD')}`;
});
// 明细表格：每页 10 条，本地分页
const PAGE_SIZE = 10;
const pageNum = ref(1);
const allList = computed(() => keyModel.table.data.value?.list || []);
const pagedList = computed(() => allList.value.slice((pageNum.value - 1) * PAGE_SIZE, pageNum.value * PAGE_SIZE));
// 明细列：周模式同时展示月、周，月模式仅展示月（PRD 5.5.3）
const columns = computed<IMobileColumn[]>(() => [
  { key: 'month', title: '月', width: 70 },
  ...(keyModel.submitted.value.periodMode === 'week' ? [{ key: 'week', title: '周', width: 100 }] : []),
  { key: 'brand', title: '品牌', width: 64 },
  { key: 'model', title: '型号', width: 110 },
  { key: 'channel', title: '渠道', width: 64 },
  { key: 'coreType', title: '核心分类', width: 90 },
  { key: 'units', title: '销量(台)', width: 80 },
  { key: 'unitsMoM', title: '销量环比', width: 90 },
  { key: 'amount', title: '销额(万)', width: 80 },
  { key: 'amountMoM', title: '销额环比', width: 90 },
  { key: 'avgPrice', title: '成交均价', width: 90 },
  { key: 'avgPriceMoM', title: '均价环比', width: 90 },
  { key: 'share', title: '市场份额', width: 90 },
  { key: 'shareChange', title: '份额变化', width: 90 },
  { key: 'rank', title: '行业排名', width: 90 },
  { key: 'rankChange', title: '排名变化', width: 80 },
]);
// 已提交筛选对应的草稿
const filterDraft = computed<FilterDraft>(() => {
  const { category, channels, coreTypes, periodMode, period } = keyModel.submitted.value;
  return { category, channels: [...channels], coreTypes: [...coreTypes], periodMode, period };
});
// 已生效的筛选项数量（渠道 / 核心分类；周期默认不计）
const filterCount = computed(() => {
  const value = keyModel.submitted.value;
  return [value.channels.length > 0, value.coreTypes.length > 0].filter(Boolean).length;
});
onMounted(async () => {
  await keyModel.loadSelection();
  keyModel.query();
});
onActivated(() => {
  if (isFirstEnter) {
    isFirstEnter = false;
    return;
  }
  keyModel.loadAll();
});
/**
 * 导出当前明细 CSV（全部明细，不受分页影响；校验无数据 / 超上限）
 */
function handleExportDetail(): void {
  if (!allList.value.length) {
    showToast(EXPORT_EMPTY_TIP);
    return;
  }
  const { headers, rows } = buildKeyModelDetailTable(allList.value, keyModel.submitted.value.periodMode);
  const tip = checkExportRows(rows.length);
  if (tip) {
    showToast(tip);
    return;
  }
  downloadCsvRows(`重点产品表现-明细-${dayjs().format('YYYYMMDD')}.csv`, headers, rows);
  showToast('已导出重点产品表现明细');
}
/**
 * 环比 / 变化值文案
 * @param {number} value 值
 * @param {string} unit 单位
 * @returns {string} 文案
 */
function change(value: number, unit: string): string {
  return `${value > 0 ? '+' : ''}${value}${unit}`;
}
/**
 * 涨跌颜色类：上升红色、下降蓝色
 * @param {number} value 值
 * @returns {string} 类名
 */
function trendClass(value: number): string {
  if (value > 0) {
    return style.up;
  }
  return value < 0 ? style.down : '';
}
/**
 * 排名变化文案：↑n / ↓n / —
 * @param {number} value 变化值
 * @returns {string} 文案
 */
function rankText(value: number): string {
  if (!value) {
    return '—';
  }
  return `${value > 0 ? '↑' : '↓'}${Math.abs(value)}`;
}
/**
 * 按草稿计算筛选分组
 * @param {FilterDraft} draft 草稿
 * @returns {IFilterSection[]} 分组
 */
function buildSections(draft: FilterDraft): IFilterSection[] {
  const periodMode = (draft.periodMode === 'month' ? 'month' : 'week') as KeyModelPeriodMode;
  return [
    // PRD V1.1：新增品类（单选，可全选）
    {
      key: 'category',
      title: '品类',
      options: getCategoryOptions('全部品类'),
      resets: { coreTypes: [] },
    },
    {
      key: 'channels',
      title: '渠道',
      multiple: true,
      options: KEY_MODEL_CHANNELS.map((item) => ({ label: item, value: item })),
    },
    {
      key: 'coreTypes',
      title: '核心分类',
      multiple: true,
      options: KEY_MODEL_CORE_TYPES.map((item) => ({ label: item, value: item })),
    },
    {
      key: 'periodMode',
      title: '周期粒度',
      options: [
        { label: '周', value: 'week' },
        { label: '月', value: 'month' },
      ],
      resets: { period: getKeyModelPeriodOptions(periodMode)[0].value },
    },
    {
      key: 'period',
      title: '时间周期',
      options: getKeyModelPeriodOptions(periodMode).map((item) => ({ label: item.label, value: item.value })),
    },
  ];
}
/**
 * 确认统计周期（周 / 月及具体周期）并查询
 * @param {{ mode: KeyModelPeriodMode; period: string }} value 周期
 */
function handlePeriodConfirm(value: { mode: KeyModelPeriodMode; period: string }): void {
  keyModel.filter.value = { ...keyModel.submitted.value, periodMode: value.mode, period: value.period };
  keyModel.query();
}
/**
 * 应用筛选并查询
 * @param {FilterDraft} draft 草稿
 */
function handleFilter(draft: FilterDraft): void {
  const periodMode = (draft.periodMode === 'month' ? 'month' : 'week') as KeyModelPeriodMode;
  const options = getKeyModelPeriodOptions(periodMode);
  const period = options.some((item) => item.value === draft.period) ? String(draft.period) : options[0].value;
  keyModel.filter.value = {
    category: String(draft.category || ALL_VALUE),
    channels: Array.isArray(draft.channels) ? [...draft.channels] : [],
    coreTypes: Array.isArray(draft.coreTypes) ? [...draft.coreTypes] : [],
    periodMode,
    period,
  };
  keyModel.query();
}
/**
 * 重置筛选
 */
function handleReset(): void {
  filterVisible.value = false;
  keyModel.reset();
}
/**
 * 下拉刷新：保留已提交筛选
 * @returns {Promise<void>} 完成
 */
async function handleRefresh(): Promise<void> {
  await keyModel.loadAll();
  refreshing.value = false;
  if (keyModel.table.error.value) {
    showToast(GTM_TIPS.loadFailed);
  }
}
/**
 * 保存所选重点产品并刷新
 * @param {string[]} names 所选型号
 * @returns {Promise<void>} 完成
 */
async function handleSaveSelection(names: string[]): Promise<void> {
  try {
    await keyModel.saveSelection(names);
    showToast('已更新重点产品');
  } catch (error) {
    showToast('保存失败，请稍后重试');
  }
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
.manageRow {
  display: flex;
  flex-shrink: 0;
  height: 28px;
  padding: 0 16px;
  // 与下方 AI 总结卡片的间距 16
  margin-bottom: 16px;
}
// 环比涨跌：上升红、下降蓝
.up {
  font-weight: 600;
  color: @gtm-danger;
}
.down {
  font-weight: 600;
  color: @gtm-link;
}
</style>
