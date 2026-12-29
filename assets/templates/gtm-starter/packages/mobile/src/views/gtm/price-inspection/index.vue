<template>
  <div :class="$style.page">
    <!-- 状态判定规则：固定在顶部，位于抓取时间和筛选上方 -->
    <div :class="$style.rules">
      <inspection-rules />
    </div>
    <!-- 抓取时间 + 筛选：与状态判定一起固定，内容在其下方滚动 -->
    <gtm-sub-bar
      :period="inspection.submitted.value.period"
      period-title="抓取时间"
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
            title="我品价格巡检智能总结"
            action-title="GTM决策"
            :summary="inspection.summary.data.value"
            :loading="inspection.summary.loading.value"
            :error="inspection.summary.error.value"
            @regenerate="inspection.regenerateSummary"
            @ask="askAi"
          />
          <!-- 巡检明细 -->
          <inspection-table
            :data="inspection.table.data.value"
            :loading="inspection.table.loading.value"
            :error="inspection.table.error.value"
            :page-num="inspection.pageNum.value"
            :page-size="inspection.pageSize.value"
            :exporting="exportingDetail"
            @retry="inspection.loadTable"
            @page="inspection.changePage"
            @detail="openEvidence"
            @process="openProcess"
            @ignore="handleIgnore"
            @export="handleExportDetail"
          />
          <gtm-data-source page="inspection" :info="inspection.dataSource.data.value" :period-label="periodLabel" />
        </div>
      </van-pull-refresh>
    </div>

    <gtm-filter-sheet
      v-model:show="filterVisible"
      :value="filterDraft"
      :build-sections="buildSections"
      @change="handleDraftChange"
      @search="handleSectionSearch"
      @confirm="handleFilter"
      @reset="handleReset"
      @action="handleSectionAction"
    />
    <activity-sheet v-model:show="activityVisible" :category-tree="inspection.categoryTree.value" @success="handleActivityCreated" />
    <gtm-process-sheet v-model:show="processVisible" :record-id="processId" @success="inspection.loadTable" />
  </div>
</template>

<script setup lang="ts">
/*
 * @Description: 移动端我品价格巡检：抓取时间/筛选 → 判定规则 → AI 总结 → 巡检明细（证据链 / 处理 / 忽略）
 *   移动端不提供底价维护与导出
 */
import { computed, onActivated, onMounted, ref } from 'vue';
import { showToast } from 'vant';
import { usePriceInspection } from '@chatbi/shared/composables/gtm/use-price-inspection';
import { useGtmStore } from '@chatbi/shared/store/modules/gtm';
import {
  ALL_VALUE,
  ENABLE_PROCESS,
  exportOverLimitTip,
  GTM_TIPS,
  INSPECTION_PROCESS_STATUS_OPTIONS,
  SHOW_AI_SUMMARY,
  WARN_LEVEL_OPTIONS,
} from '@chatbi/shared/constants/gtm';
import { getInspectionExportRowsApi } from '@chatbi/shared/api/gtm';
import { getHttpStatus } from '@chatbi/shared/api/gtm/request';
import {
  createDefaultPeriod,
  createInspectionFilter,
  getCategoryOptions,
  getSubCategoryOptions,
  isColorFilterVisible,
} from '@chatbi/shared/utils/gtm-filter';
import { checkExportRows, downloadXlsxSheets } from '@chatbi/shared/utils/gtm-data/export';
import { buildInspectionExportSheets } from '@chatbi/shared/utils/gtm-export-detail';
import { getExportDateTag, getPeriodLabel } from '@chatbi/shared/utils/gtm-format';
import type {
  IActivity,
  IInspectionFilter,
  IInspectionRow,
  IOption,
  IPeriodValue,
  WarnLevel,
} from '@chatbi/shared/types/gtm';
import GtmAiSummary from '@/components/gtm/gtm-ai-summary.vue';
import GtmDataSource from '@/components/gtm/gtm-data-source.vue';
import GtmFilterSheet from '@/components/gtm/gtm-filter-sheet.vue';
import GtmProcessSheet from '@/components/gtm/gtm-process-sheet.vue';
import GtmSubBar from '@/components/gtm/gtm-sub-bar.vue';
import type { FilterDraft, IFilterSection } from '@/components/gtm/types';
import { useGtmAsk } from '@/composables/use-gtm-ask';
import { useGtmEvidence } from '@/composables/use-gtm-evidence';
import { useGtmPageActions } from '@/composables/use-gtm-page-actions';
import ActivitySheet from './activity-sheet.vue';
import InspectionRules from './inspection-rules.vue';
import InspectionTable from './inspection-table.vue';

defineOptions({ name: 'GtmPriceInspection' });

useGtmPageActions({ refresh: () => handleRefresh() });

const { askAi } = useGtmAsk();
const { openEvidence: pushEvidence } = useGtmEvidence();
const gtmStore = useGtmStore();
const inspection = usePriceInspection();

// 默认筛选（用于统计已生效筛选数量）
const defaultFilter = computed(() => createInspectionFilter(ALL_VALUE));
// 参与筛选弹窗的字段
const FILTER_KEYS = [
  'category',
  'channels',
  'subCategories',
  'warnLevels',
  'activityId',
  'processStatus',
  'shopName',
  'models',
  'colors',
] as const;

// 颜色搜索关键字（预设颜色本地过滤）
const colorKeyword = ref('');
// 下拉刷新中
const refreshing = ref(false);
// 明细导出中
const exportingDetail = ref(false);
// 是否首次进入
let isFirstEnter = true;
// 弹窗显隐
const filterVisible = ref(false);
const processVisible = ref(false);
const activityVisible = ref(false);
// 处理记录
const processId = ref('');

// 已提交筛选对应的草稿
const filterDraft = computed<FilterDraft>(() => {
  const draft: FilterDraft = {};
  FILTER_KEYS.forEach((key) => {
    const value = inspection.submitted.value[key];
    draft[key] = Array.isArray(value) ? [...value] : value;
  });
  return draft;
});
// 已生效筛选项数量：与默认值不同，且不是“全部”
const filterCount = computed(
  () =>
    FILTER_KEYS.filter((key) => {
      const value = inspection.submitted.value[key];
      if (Array.isArray(value)) {
        return value.length > 0;
      }
      return value !== defaultFilter.value[key] && value !== ALL_VALUE && value !== '';
    }).length,
);
// 统计周期文案
const periodLabel = computed(() => getPeriodLabel(inspection.submitted.value.period));
// 活动选项
const activityOptions = computed<IOption[]>(() => [
  { label: '全部活动', value: ALL_VALUE },
  ...inspection.activities.value.map((item) => ({ label: item.name, value: item.id })),
]);

onMounted(() => {
  inspection.init();
});

onActivated(() => {
  if (isFirstEnter) {
    isFirstEnter = false;
    return;
  }
  // 从每日重点工作跳转携带了筛选项：应用后重新查询，否则仅刷新
  const pending = gtmStore.consumePendingInspectionFilter();
  if (Object.keys(pending).length) {
    inspection.applyFilter(pending);
    return;
  }
  inspection.loadAll();
});

/**
 * 按草稿计算筛选分组（品类 → 品类细分联动）
 * @param {FilterDraft} draft 草稿
 * @returns {IFilterSection[]} 分组
 */
function buildSections(draft: FilterDraft): IFilterSection[] {
  const category = String(draft.category || ALL_VALUE);
  const tree = inspection.categoryTree.value;
  // PRD V1.1：品类（单选）、渠道 / 品类细分 / 预警等级（多选）、活动、处理状态（单选）、店铺（单选）、型号（多选 + 搜索）、颜色（多选，仅冰箱）
  return [
    {
      key: 'category',
      title: '品类',
      options: getCategoryOptions('全部品类', tree),
      resets: { subCategories: [], shopName: ALL_VALUE, models: [], colors: [] },
    },
    {
      key: 'channels',
      title: '渠道',
      options: inspection.channelOptions.value.filter((item) => item.value !== ALL_VALUE),
      multiple: true,
    },
    {
      key: 'subCategories',
      title: '品类细分',
      options: getSubCategoryOptions(category, '全部品类细分', tree).slice(1),
      multiple: true,
    },
    {
      key: 'warnLevels',
      title: '预警等级',
      options: WARN_LEVEL_OPTIONS.filter((item) => item.value !== ALL_VALUE),
      multiple: true,
    },
    { key: 'activityId', title: '活动', options: activityOptions.value, actionLabel: '新建活动' },
    { key: 'processStatus', title: '处理状态', options: INSPECTION_PROCESS_STATUS_OPTIONS },
    {
      key: 'shopName',
      title: '店铺名称',
      options: [{ label: '全部店铺', value: ALL_VALUE }, ...inspection.shopOptions.value],
      searchable: true,
      searchPlaceholder: '输入店铺名称搜索',
      popup: true,
      loading: inspection.shopLoading.value,
    },
    {
      key: 'models',
      title: '型号',
      options: inspection.modelOptions.value,
      multiple: true,
      searchable: true,
      searchPlaceholder: '输入型号搜索',
      popup: true,
      loading: inspection.modelLoading.value,
    },
    ...(isColorFilterVisible(category)
      ? [
          {
            key: 'colors',
            title: '颜色',
            options: inspection.colorOptions.value
              .filter((name) => name.includes(colorKeyword.value.trim()))
              .map((name) => ({ label: name, value: name })),
            multiple: true,
            searchable: true,
            searchPlaceholder: '搜索颜色（如：云砚）',
          },
        ]
      : []),
  ];
}

/**
 * 草稿变化：同步品类到编辑中的筛选，触发型号 / 店铺选项联动加载
 * @param {FilterDraft} draft 草稿
 */
function handleDraftChange(draft: FilterDraft): void {
  const category = String(draft.category);
  if (inspection.filter.value.category !== category) {
    inspection.filter.value = { ...inspection.filter.value, category };
  }
}

/**
 * 筛选分组输入关键字：型号 / 店铺远程搜索，颜色本地过滤
 * @param {string} key 分组 key
 * @param {string} keyword 关键字
 */
function handleSectionSearch(key: string, keyword: string): void {
  if (key === 'models') {
    inspection.searchModels(keyword);
  } else if (key === 'shopName') {
    inspection.searchShops(keyword);
  } else if (key === 'colors') {
    colorKeyword.value = keyword;
  }
}

/**
 * 切换抓取时间后立即查询
 * @param {IPeriodValue} period 时间周期
 */
function handlePeriod(period: IPeriodValue): void {
  inspection.filter.value = { ...inspection.submitted.value, period };
  inspection.query();
}

/**
 * 应用筛选并查询
 * @param {FilterDraft} draft 草稿
 */
function handleFilter(draft: FilterDraft): void {
  const levels = new Set<string>(WARN_LEVEL_OPTIONS.map((item) => item.value));
  inspection.filter.value = {
    ...inspection.submitted.value,
    category: String(draft.category),
    channels: toList(draft.channels),
    subCategories: toList(draft.subCategories),
    warnLevels: toList(draft.warnLevels).filter((level): level is WarnLevel => levels.has(level) && level !== ALL_VALUE),
    activityId: String(draft.activityId),
    // 取消选择活动后恢复抓取时间为今日（选择活动时后端忽略抓取时间）
    period:
      String(draft.activityId) === ALL_VALUE && inspection.submitted.value.activityId !== ALL_VALUE
        ? createDefaultPeriod()
        : inspection.submitted.value.period,
    processStatus: String(draft.processStatus) as IInspectionFilter['processStatus'],
    shopName: String(draft.shopName || ALL_VALUE),
    models: toList(draft.models),
    // 颜色仅冰箱品类生效
    colors: isColorFilterVisible(String(draft.category)) ? toList(draft.colors) : [],
  };
  inspection.query();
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
 * 筛选分组操作入口：活动分组打开新建活动页
 * @param {string} key 分组 key
 */
function handleSectionAction(key: string): void {
  if (key === 'activityId') {
    activityVisible.value = true;
  }
}

/**
 * 活动创建成功：刷新活动列表，选中新活动并查询
 * @param {IActivity} activity 新活动
 * @returns {Promise<void>} 完成
 */
async function handleActivityCreated(activity: IActivity): Promise<void> {
  await inspection.loadActivities();
  filterVisible.value = false;
  inspection.filter.value = { ...inspection.submitted.value, activityId: activity.id };
  inspection.query();
}

/**
 * 重置筛选
 */
function handleReset(): void {
  filterVisible.value = false;
  inspection.reset();
}

/**
 * 导出明细：拉取所选筛选范围内的全部明细，一次导出「修改前」「修改后」两个 sheet
 * @returns {Promise<void>} 完成
 */
async function handleExportDetail(): Promise<void> {
  if (exportingDetail.value) {
    return;
  }
  exportingDetail.value = true;
  try {
    const { rows, truncated, total } = await getInspectionExportRowsApi(inspection.submitted.value);
    // 无数据不生成文件；超过单次导出上限提示缩小范围（PRD 5.1.4.4）
    const tip = truncated ? exportOverLimitTip(total) : checkExportRows(rows.length);
    if (tip) {
      showToast(tip);
      return;
    }
    downloadXlsxSheets(
      `我品价格巡检_明细_${getExportDateTag(inspection.submitted.value.period)}`,
      buildInspectionExportSheets(rows),
    );
    showToast(`已导出 ${rows.length} 条明细`);
  } catch (error) {
    showToast(error instanceof Error && error.message ? error.message : '导出失败，请稍后重试');
  } finally {
    exportingDetail.value = false;
  }
}
/**
 * 下拉刷新：保留筛选、页码
 * @returns {Promise<void>} 完成
 */
async function handleRefresh(): Promise<void> {
  await inspection.loadAll();
  refreshing.value = false;
  if (inspection.table.error.value) {
    showToast(GTM_TIPS.loadFailed);
  }
}

/**
 * 查看证据链
 * @param {IInspectionRow} row 巡检记录
 */
function openEvidence(row: IInspectionRow): void {
  pushEvidence({ scene: 'own', id: row.id, period: inspection.submitted.value.period });
}

/**
 * 发起处理
 * @param {IInspectionRow} row 巡检记录
 */
function openProcess(row: IInspectionRow): void {
  // 后端暂未提供处理接口：先提示，不弹层
  if (!ENABLE_PROCESS) {
    showToast(GTM_TIPS.processUnavailable);
    return;
  }
  processId.value = row.id;
  processVisible.value = true;
}

/**
 * 忽略预警
 * @param {IInspectionRow} row 巡检记录
 * @returns {Promise<void>} 完成
 */
async function handleIgnore(row: IInspectionRow): Promise<void> {
  try {
    await inspection.ignore(row.id);
    showToast('已忽略该预警');
  } catch (error) {
    // 409：该预警已忽略或当前无需处理（列表已刷新）；其余按后端提示展示
    if (getHttpStatus(error) === 409) {
      showToast('该预警已被忽略或当前无需处理');
    } else {
      showToast(error instanceof Error ? error.message : '操作失败，请稍后重试');
    }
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

// 状态判定：固定在顶部，上内边距 12，左右 12
.rules {
  flex-shrink: 0;
  padding: 12px 12px 0;
}

// 顶部间距由固定的抓取时间 + 筛选条下内边距（12）提供
.body {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 0 12px 12px;
}
</style>
