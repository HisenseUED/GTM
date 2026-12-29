<template>
  <div :class="$style.page">
    <gtm-sub-bar
      :period="monitor.submitted.value.period"
      :filter-count="filterCount"
      @update:period="handlePeriod"
      @filter="filterVisible = true"
    />
    <div :class="$style.scroll">
      <van-pull-refresh v-model="refreshing" @refresh="handleRefresh">
        <div :class="$style.body">
          <!-- AI 总结 -->
          <gtm-ai-summary
            v-if="SHOW_AI_SUMMARY"
            title="AI总结与建议"
            :summary="monitor.summary.data.value"
            :loading="monitor.summary.loading.value"
            :error="monitor.summary.error.value"
            @regenerate="monitor.regenerateSummary"
            action-title="GTM决策"
            @ask="askAi"
          />
          <!-- 价格监控明细 -->
          <competitor-table
            :data="monitor.table.data.value"
            :loading="monitor.table.loading.value"
            :error="monitor.table.error.value"
            :is-period="isPeriod"
            :page-num="monitor.pageNum.value"
            :page-size="monitor.pageSize.value"
            :exporting="exportingDetail"
            @retry="monitor.loadAll"
            @page="monitor.changePage"
            @detail="openEvidence"
            @price-detail="openPriceDetail"
            @export="handleExportDetail"
          />
          <gtm-data-source page="competitor" :info="monitor.dataSource.data.value" :period-label="periodLabel" />
        </div>
      </van-pull-refresh>
    </div>

    <gtm-filter-sheet
      v-model:show="filterVisible"
      :value="filterDraft"
      :build-sections="buildSections"
      @change="handleDraftChange"
      @search="handleModelSearch"
      @confirm="handleFilter"
      @reset="handleReset"
    />
    <gtm-price-detail-sheet
      v-model:show="priceDetailVisible"
      :row="priceDetailRow"
      :period="monitor.submitted.value.period"
      :data-source="monitor.dataSource.data.value"
    />
  </div>
</template>

<script setup lang="ts">
/*
 * @Description: 移动端竞品价格监控：周期/筛选（品牌 → 型号联动）→ AI 总结 → 监控明细（证据链 / 价格明细）
 */
import { computed, onActivated, onMounted, ref } from 'vue';
import { showToast } from 'vant';
import { useGtmStore } from '@chatbi/shared/store/modules/gtm';
import { useCompetitorMonitor } from '@chatbi/shared/composables/gtm/use-competitor-monitor';
import { getCompetitorExportRowsApi } from '@chatbi/shared/api/gtm';
import {
  ALL_VALUE,
  exportOverLimitTip,
  GTM_TIPS,
  MAX_COMPETITOR_MODELS,
  PRICE_GAP_OPTIONS,
  SHOW_AI_SUMMARY,
} from '@chatbi/shared/constants/gtm';
import { getCategoryOptions, getSubCategoryOptions, isColorFilterVisible } from '@chatbi/shared/utils/gtm-filter';
import { checkExportRows, downloadXlsxSheets } from '@chatbi/shared/utils/gtm-data/export';
import { buildCompetitorExportSheet } from '@chatbi/shared/utils/gtm-export-detail';
import { getExportDateTag, getPeriodLabel, isRangePeriod } from '@chatbi/shared/utils/gtm-format';
import type {
  ICompetitorAdjust,
  IOption,
  IPeriodValue,
} from '@chatbi/shared/types/gtm';
import GtmAiSummary from '@/components/gtm/gtm-ai-summary.vue';
import GtmDataSource from '@/components/gtm/gtm-data-source.vue';
import GtmFilterSheet from '@/components/gtm/gtm-filter-sheet.vue';
import GtmPriceDetailSheet from '@/components/gtm/gtm-price-detail-sheet.vue';
import GtmSubBar from '@/components/gtm/gtm-sub-bar.vue';
import type { FilterDraft, IFilterSection } from '@/components/gtm/types';
import { useGtmAsk } from '@/composables/use-gtm-ask';
import { useGtmEvidence } from '@/composables/use-gtm-evidence';
import { useGtmPageActions } from '@/composables/use-gtm-page-actions';
import CompetitorTable from './competitor-table.vue';

defineOptions({ name: 'GtmCompetitorMonitor' });

useGtmPageActions({ refresh: () => handleRefresh() });

const gtmStore = useGtmStore();
const { askAi } = useGtmAsk();
const { openEvidence: pushEvidence } = useGtmEvidence();
const monitor = useCompetitorMonitor(gtmStore.defaultCategory);

// 颜色搜索关键字（预设颜色本地过滤）
const colorKeyword = ref('');
// 下拉刷新中
const refreshing = ref(false);
// 明细导出中
const exportingDetail = ref(false);
// 是否首次进入
let isFirstEnter = true;
// 弹窗
const filterVisible = ref(false);
const priceDetailVisible = ref(false);
const priceDetailRow = ref<ICompetitorAdjust | null>(null);

// 是否可跨品类（后端按登录人权限裁剪，与我品价格巡检共用筛选下拉接口）
const canSwitchCategory = computed(() => gtmStore.canSwitchCategory);
// 是否区间周期（字段随时间周期变化）
const isPeriod = computed(() => isRangePeriod(monitor.submitted.value.period));
// 统计周期
const periodLabel = computed(() => getPeriodLabel(monitor.submitted.value.period));
// 已提交筛选对应的草稿
const filterDraft = computed<FilterDraft>(() => {
  const { category, subCategories, ownModels, competitorBrands, competitorModels, colors, priceGap } =
    monitor.submitted.value;
  return {
    category,
    subCategories: [...subCategories],
    ownModels: [...ownModels],
    colors: [...colors],
    competitorBrands: [...competitorBrands],
    competitorModels: [...competitorModels],
    priceGap,
  };
});
// 与默认值不同的筛选项数量
const filterCount = computed(() => {
  const value = monitor.submitted.value;
  return [
    value.category !== ALL_VALUE && value.category !== gtmStore.defaultCategory,
    value.subCategories.length > 0,
    value.ownModels.length > 0,
    value.colors.length > 0,
    value.competitorBrands.length > 0,
    value.competitorModels.length > 0,
    value.priceGap !== ALL_VALUE,
  ].filter(Boolean).length;
});

onMounted(() => {
  loadFilterOptions();
  monitor.query();
});

onActivated(() => {
  if (isFirstEnter) {
    isFirstEnter = false;
    return;
  }
  monitor.loadAll();
});

/**
 * 加载筛选下拉（品类/渠道），失败仅提示，不阻塞数据查询
 * @returns {Promise<void>} 完成
 */
async function loadFilterOptions(): Promise<void> {
  try {
    await gtmStore.loadFilterOptions();
  } catch (error) {
    showToast('筛选项加载失败，请刷新重试');
  }
}
/**
 * 按草稿计算筛选分组（品类 → 细分 / 我品型号，品牌 → 竞品型号）
 * @param {FilterDraft} draft 草稿
 * @returns {IFilterSection[]} 分组
 */
function buildSections(draft: FilterDraft): IFilterSection[] {
  const category = String(draft.category || ALL_VALUE);
  const tree = gtmStore.categoryTree;
  const ownCategory = tree.filter((item) => item.value === gtmStore.defaultCategory).map<IOption>((item) => ({
    label: item.label,
    value: item.value,
  }));
  // PRD V1.1：品类（单选）、品类细分 / 我品型号 / 颜色 / 竞对品牌 / 竞品型号（多选）、价差范围（单选）
  return [
    {
      key: 'category',
      title: '品类',
      options: canSwitchCategory.value ? getCategoryOptions('全部品类', tree) : ownCategory,
      resets: { subCategories: [], ownModels: [], colors: [], competitorBrands: [], competitorModels: [] },
    },
    {
      key: 'subCategories',
      title: '品类细分',
      options: getSubCategoryOptions(category, '全部品类细分', tree).slice(1),
      multiple: true,
    },
    {
      key: 'ownModels',
      title: '我品型号',
      options: monitor.ownModelOptions.value,
      multiple: true,
      searchable: true,
      searchPlaceholder: '输入我品型号搜索',
      popup: true,
      loading: monitor.ownModelLoading.value,
    },
    // 颜色仅冰箱品类展示，位于「我品型号」与「竞对品牌」之间
    ...(isColorFilterVisible(category)
      ? [
          {
            key: 'colors',
            title: '颜色',
            options: monitor.colorOptions.value
              .filter((name) => name.includes(colorKeyword.value.trim()))
              .map((name) => ({ label: name, value: name })),
            multiple: true,
            searchable: true,
            searchPlaceholder: '搜索颜色（如：云砚）',
          },
        ]
      : []),
    {
      key: 'competitorBrands',
      title: '竞对品牌',
      options: monitor.brandOptions.value.filter((item) => item.value !== ALL_VALUE),
      multiple: true,
      resets: { competitorModels: [] },
    },
    {
      key: 'competitorModels',
      title: '竞品型号',
      options: monitor.competitorModelOptions.value,
      multiple: true,
      max: MAX_COMPETITOR_MODELS,
      searchable: true,
      searchPlaceholder: '输入竞品型号搜索',
      popup: true,
      loading: monitor.competitorModelLoading.value,
    },
    { key: 'priceGap', title: '价差范围', options: PRICE_GAP_OPTIONS },
  ];
}

/**
 * 草稿变化：同步品类与品牌，触发型号选项异步联动加载
 * @param {FilterDraft} draft 草稿
 */
function handleDraftChange(draft: FilterDraft): void {
  const category = String(draft.category);
  const brands = toList(draft.competitorBrands);
  if (monitor.filter.value.category !== category) {
    monitor.filter.value.category = category;
  }
  if (monitor.filter.value.competitorBrands.join('|') !== brands.join('|')) {
    monitor.filter.value.competitorBrands = brands;
  }
}

/**
 * 切换时间周期后立即查询
 * @param {IPeriodValue} period 时间周期
 */
function handlePeriod(period: IPeriodValue): void {
  monitor.filter.value = { ...monitor.submitted.value, period };
  monitor.query();
}

/**
 * 应用筛选并查询（型号为远程搜索结果，已选值不再按当前选项过滤）
 * @param {FilterDraft} draft 草稿
 */
function handleFilter(draft: FilterDraft): void {
  monitor.filter.value = {
    ...monitor.submitted.value,
    category: String(draft.category),
    subCategories: toList(draft.subCategories),
    ownModels: toList(draft.ownModels),
    // 颜色仅冰箱品类生效
    colors: isColorFilterVisible(String(draft.category)) ? toList(draft.colors) : [],
    competitorBrands: toList(draft.competitorBrands),
    competitorModels: toList(draft.competitorModels),
    priceGap: String(draft.priceGap || ALL_VALUE),
  };
  monitor.query();
}
/**
 * 草稿值转数组（多选分组）
 * @param {string | string[] | undefined} value 草稿值
 * @returns {string[]} 数组
 */
function toList(value: string | string[] | undefined): string[] {
  return Array.isArray(value) ? [...value] : [];
}


/**
 * 型号分组输入关键字：远程搜索对应型号
 * @param {string} key 分组 key
 * @param {string} keyword 关键字
 */
function handleModelSearch(key: string, keyword: string): void {
  if (key === 'ownModels') {
    monitor.searchOwnModels(keyword);
  } else if (key === 'competitorModels') {
    monitor.searchCompetitorModels(keyword);
  } else if (key === 'colors') {
    colorKeyword.value = keyword;
  }
}
/**
 * 重置筛选
 */
function handleReset(): void {
  filterVisible.value = false;
  monitor.reset();
}

/**
 * 导出竞品价格监控明细：拉取所选筛选范围内的全部明细（Excel），列与当前模式一致
 * @returns {Promise<void>} 完成
 */
async function handleExportDetail(): Promise<void> {
  if (exportingDetail.value) {
    return;
  }
  exportingDetail.value = true;
  try {
    const { list, truncated, total } = await getCompetitorExportRowsApi(monitor.submitted.value);
    // 无数据不生成文件；超过单次导出上限提示缩小范围（PRD 5.1.4.4）
    const tip = truncated ? exportOverLimitTip(total) : checkExportRows(list.length);
    if (tip) {
      showToast(tip);
      return;
    }
    downloadXlsxSheets(`竞品价格监控_明细_${getExportDateTag(monitor.submitted.value.period)}`, [
      buildCompetitorExportSheet(list),
    ]);
    showToast(`已导出 ${list.length} 条明细`);
  } catch (error) {
    showToast(error instanceof Error && error.message ? error.message : '导出失败，请稍后重试');
  } finally {
    exportingDetail.value = false;
  }
}
/**
 * 下拉刷新：保留已提交筛选
 * @returns {Promise<void>} 完成
 */
async function handleRefresh(): Promise<void> {
  await monitor.loadAll();
  refreshing.value = false;
  if (monitor.table.error.value) {
    showToast(GTM_TIPS.loadFailed);
  }
}

/**
 * 查看证据链
 * @param {ICompetitorAdjust} row 竞品记录
 */
function openEvidence(row: ICompetitorAdjust): void {
  pushEvidence({ scene: 'competitor', id: row.id, period: monitor.submitted.value.period });
}

/**
 * 查看价格明细
 * @param {ICompetitorAdjust} row 竞品记录
 */
function openPriceDetail(row: ICompetitorAdjust): void {
  priceDetailRow.value = row;
  priceDetailVisible.value = true;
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

// 顶部间距由固定的二级筛选条下内边距（12）提供，内容滚动时在其下方裁切
.body {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 0 12px 12px;
}
</style>
