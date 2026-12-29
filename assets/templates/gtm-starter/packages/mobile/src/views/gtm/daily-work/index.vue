<template>
  <div :class="$style.page">
    <gtm-sub-bar
      :period="daily.submitted.value.period"
      :filter-count="filterCount"
      @update:period="handlePeriod"
      @filter="filterVisible = true"
    />
    <div ref="scrollRef" :class="$style.scroll">
      <van-pull-refresh v-model="refreshing" @refresh="handleRefresh">
        <div :class="$style.body">
          <gtm-ai-summary
            v-if="SHOW_AI_SUMMARY"
            title="工作总览"
            :summary="daily.summary.data.value"
            :loading="daily.summary.loading.value"
            :error="daily.summary.error.value"
            @regenerate="daily.summary.run(daily.submitted.value)"
            @ask="askAi"
          />
          <daily-metrics
            :data="daily.metrics.data.value"
            :loading="daily.metrics.loading.value"
            :error="daily.metrics.error.value"
            :period-label="periodLabel"
            @jump="goInspectionWithFilter"
            @retry="daily.metrics.run(daily.submitted.value)"
          />
          <daily-overview
            :data="daily.overview.data.value"
            :loading="daily.overview.loading.value"
            :error="daily.overview.error.value"
            :period-label="periodLabel"
            @jump="goInspection"
            @retry="daily.overview.run(daily.submitted.value)"
          />
          <daily-key-products
            v-if="SHOW_KEY_PRODUCTS"
            :data="daily.keyProducts.data.value"
            :loading="daily.keyProducts.loading.value"
            :error="daily.keyProducts.error.value"
            :period-label="periodLabel"
            :show-trend="showKeyTrend"
            @add="pickerVisible = true"
            @jump="router.push({ name: GTM_ROUTES.keyModel })"
            @retry="daily.reloadKeyProducts"
          />
          <daily-warnings
            :data="daily.warnings.data.value"
            :loading="daily.warnings.loading.value"
            :error="daily.warnings.error.value"
            :count-prefix="countPrefix"
            @jump="goInspection"
            @retry="daily.reloadWarnings"
            @detail="openEvidence('own', $event.id)"
            @process="openProcess($event.id)"
            @ignore="handleIgnore($event.id)"
          />
          <daily-adjusts
            :data="daily.adjusts.data.value"
            :loading="daily.adjusts.loading.value"
            :error="daily.adjusts.error.value"
            :count-prefix="countPrefix"
            @jump="router.push({ name: GTM_ROUTES.competitor })"
            @retry="daily.adjusts.run(daily.submitted.value)"
            @detail="openEvidence('competitor', $event.id)"
          />
          <daily-new-products
            v-if="SHOW_NEW_PRODUCTS"
            :data="daily.newProducts.data.value"
            :loading="daily.newProducts.loading.value"
            :error="daily.newProducts.error.value"
            :count-prefix="countPrefix"
            @jump="router.push({ name: GTM_ROUTES.launch })"
            @retry="daily.newProducts.run(daily.submitted.value)"
            @detail="openLaunchSheet"
          />
          <gtm-data-source page="daily" :info="daily.dataSource.data.value" :period-label="periodLabel" />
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
    <gtm-export-sheet
      v-if="SHOW_EXPORT"
      v-model:show="exportVisible"
      module-name="每日重点工作"
      module-key="daily"
      :filter="{ ...daily.submitted.value }"
    />
    <gtm-process-sheet v-model:show="processVisible" :record-id="processId" @success="daily.reloadWarnings" />
    <gtm-key-product-picker
      v-if="SHOW_KEY_PRODUCTS"
      v-model:show="pickerVisible"
      :options="keyProductManage.options.value"
      :selected="keyProductNames"
      :max="keyProductManage.max"
      @confirm="handleKeyProductConfirm"
    />
  </div>
</template>

<script setup lang="ts">
/*
 * @Description: 移动端每日重点工作：周期/筛选 → AI 总览 / 核心指标 / 违规概览 / 价格预警 / 竞品调价
 */
import { computed, onActivated, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { showToast } from 'vant';
import { useGtmStore } from '@chatbi/shared/store/modules/gtm';
import { useDailyWork } from '@chatbi/shared/composables/gtm/use-daily-work';
import { useKeyProductManage } from '@chatbi/shared/composables/gtm/use-key-product-manage';
import {
  ALL_VALUE,
  ENABLE_PROCESS,
  GTM_ROUTES,
  GTM_TIPS,
  SHOW_AI_SUMMARY,
  SHOW_EXPORT,
  SHOW_KEY_PRODUCTS,
  SHOW_NEW_PRODUCTS,
} from '@chatbi/shared/constants/gtm';
import { dailyToInspectionFilter, getCategoryOptions, getSubCategoryOptions } from '@chatbi/shared/utils/gtm-filter';
import { getPeriodCountPrefix, getPeriodLabel } from '@chatbi/shared/utils/gtm-format';
import type { IEvidenceQuery, IOption, IPeriodValue } from '@chatbi/shared/types/gtm';
import type { ILaunchRow } from '@chatbi/shared/types/gtm-pages';
import GtmAiSummary from '@/components/gtm/gtm-ai-summary.vue';
import GtmDataSource from '@/components/gtm/gtm-data-source.vue';
import GtmExportSheet from '@/components/gtm/gtm-export-sheet.vue';
import GtmFilterSheet from '@/components/gtm/gtm-filter-sheet.vue';
import GtmProcessSheet from '@/components/gtm/gtm-process-sheet.vue';
import GtmSubBar from '@/components/gtm/gtm-sub-bar.vue';
import type { FilterDraft, IFilterSection } from '@/components/gtm/types';
import { useGtmAsk } from '@/composables/use-gtm-ask';
import { useGtmEvidence } from '@/composables/use-gtm-evidence';
import { useGtmPageActions } from '@/composables/use-gtm-page-actions';
import GtmKeyProductPicker from '@/components/gtm/gtm-key-product-picker.vue';
import DailyAdjusts from './daily-adjusts.vue';
import DailyKeyProducts from './daily-key-products.vue';
import DailyMetrics from './daily-metrics.vue';
import DailyNewProducts from './daily-new-products.vue';
import DailyOverview from './daily-overview.vue';
import DailyWarnings from './daily-warnings.vue';

defineOptions({ name: 'GtmDailyWork' });

useGtmPageActions({
  refresh: () => handleRefresh(),
  // V1.1 日报导出（设计稿顶栏下载图标）
  export: SHOW_EXPORT ? () => { exportVisible.value = true; } : undefined,
});
// 导出弹窗
const exportVisible = ref(false);

const router = useRouter();
const gtmStore = useGtmStore();
const { askAi } = useGtmAsk();
const { openEvidence: pushEvidence } = useGtmEvidence();
const daily = useDailyWork(gtmStore.defaultCategory);

// 下拉刷新中
const refreshing = ref(false);
// 滚动容器
const scrollRef = ref<HTMLElement | null>(null);
// 是否首次进入（keep-alive 激活时跳过重复加载）
let isFirstEnter = true;
// 筛选弹窗
const filterVisible = ref(false);
// 证据链弹窗
// 处理弹窗
const processVisible = ref(false);
const processId = ref('');

// 是否可切换品类（后端按登录人权限裁剪，与我品价格巡检共用筛选下拉接口）
const canSwitchCategory = computed(() => gtmStore.canSwitchCategory);
// 重点产品型号设置页
const pickerVisible = ref(false);
// 管理重点产品：型号字典与保存（型号不带品牌 ↔ 字典名称带品牌）
const keyProductManage = useKeyProductManage();
// 当前重点产品（字典名称）
const keyProductNames = computed(() =>
  keyProductManage.toNames((daily.keyProducts.data.value || []).map((item) => item.model)),
);
// 进入页面即加载型号字典，打开弹窗时已选型号可直接回显
keyProductManage.loadOptions();
/**
 * 确认重点产品：保存后刷新重点产品指标
 * @param {string[]} names 所选型号（字典名称）
 * @returns {Promise<void>} 完成
 */
async function handleKeyProductConfirm(names: string[]): Promise<void> {
  try {
    await keyProductManage.save(names);
    showToast('已更新重点产品');
    daily.reloadKeyProducts();
  } catch (error) {
    showToast('保存失败，请稍后重试');
  }
}
/**
 * 打开竞品百科页（竞品上新提醒卡片）
 * @param {ILaunchRow} row 竞品
 */
function openLaunchSheet(row: ILaunchRow): void {
  router.push({ name: GTM_ROUTES.launchDetail, query: { id: row.id } });
}
// 已提交筛选对应的草稿
const filterDraft = computed<FilterDraft>(() => {
  const { channels, category, subCategories } = daily.submitted.value;
  return { category, subCategories: [...subCategories], channels: [...channels] };
});
// 与账号默认值不同的筛选项数量
const filterCount = computed(() => {
  const { channels, category, subCategories } = daily.submitted.value;
  // 全渠道 / 全部品类 / 全部品类细分不算选中
  return [
    channels.length > 0,
    category !== ALL_VALUE && category !== gtmStore.defaultCategory,
    subCategories.length > 0,
  ].filter(Boolean).length;
});
// 已提交筛选的周期文案
const periodLabel = computed(() => getPeriodLabel(daily.submitted.value.period));
// 重点产品趋势图：今日 / 昨日为单日周期，不显示
const showKeyTrend = computed(() => !['today', 'yesterday'].includes(daily.submitted.value.period.type));
// 统计前缀
const countPrefix = computed(() => getPeriodCountPrefix(daily.submitted.value.period));

onMounted(() => {
  loadFilterOptions();
  daily.query();
});

onActivated(() => {
  // 点击功能进入页面时刷新数据（保留已提交筛选）
  if (isFirstEnter) {
    isFirstEnter = false;
    return;
  }
  daily.loadAll();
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
 * 按草稿计算筛选分组（品类 → 品类细分联动）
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
  // PRD V1.1：品类（单选）、品类细分（多选）、渠道（多选），多选分组未选时表示全部
  return [
    {
      key: 'category',
      title: '品类',
      options: canSwitchCategory.value ? getCategoryOptions('全部品类', tree) : ownCategory,
      resets: { subCategories: [] },
    },
    {
      key: 'subCategories',
      title: '品类细分',
      options: getSubCategoryOptions(category, '全部品类细分', tree).slice(1),
      multiple: true,
    },
    { key: 'channels', title: '渠道', options: gtmStore.channelList, multiple: true },
  ];
}

/**
 * 切换时间周期后立即查询
 * @param {IPeriodValue} period 时间周期
 */
function handlePeriod(period: IPeriodValue): void {
  daily.filter.value = { ...daily.submitted.value, period };
  daily.query();
}

/**
 * 应用筛选并查询
 * @param {FilterDraft} draft 草稿
 */
function handleFilter(draft: FilterDraft): void {
  daily.filter.value = {
    ...daily.submitted.value,
    channels: toList(draft.channels),
    category: String(draft.category),
    subCategories: toList(draft.subCategories),
  };
  daily.query();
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
 * 重置为账号默认筛选
 */
function handleReset(): void {
  filterVisible.value = false;
  daily.reset();
}

/**
 * 下拉刷新：保留已提交筛选重查
 * @returns {Promise<void>} 完成
 */
async function handleRefresh(): Promise<void> {
  await daily.loadAll();
  refreshing.value = false;
  if (daily.metrics.error.value) {
    showToast(GTM_TIPS.loadFailed);
  }
}

/**
 * 跳转我品价格巡检
 */
function goInspection(): void {
  router.push({ name: GTM_ROUTES.inspection });
}
/**
 * 携带当前已提交的筛选项（渠道 / 品类 / 品类细分 / 时间）跳转我品价格巡检
 */
function goInspectionWithFilter(): void {
  gtmStore.setPendingInspectionFilter(dailyToInspectionFilter(daily.submitted.value, gtmStore.channelList));
  goInspection();
}

/**
 * 打开证据链
 * @param {'own' | 'competitor'} scene 场景
 * @param {string} id 记录 ID
 */
function openEvidence(scene: 'own' | 'competitor', id: string): void {
  const query: IEvidenceQuery = { scene, id, period: daily.submitted.value.period };
  // 竞品调价提醒证据链：每日页来源固定传 source: 'daily'（竞品价格监控明细不传）
  if (scene === 'competitor') {
    query.source = 'daily';
  }
  pushEvidence(query);
}

/**
 * 打开价格异常处理
 * @param {string} id 预警 ID
 */
function openProcess(id: string): void {
  // 后端暂未提供处理接口：先提示，不弹层
  if (!ENABLE_PROCESS) {
    showToast(GTM_TIPS.processUnavailable);
    return;
  }
  processId.value = id;
  processVisible.value = true;
}

/**
 * 忽略预警
 * @param {string} id 预警 ID
 * @returns {Promise<void>} 完成
 */
async function handleIgnore(id: string): Promise<void> {
  try {
    await daily.ignoreWarning(id);
    showToast('已忽略该预警');
  } catch (error) {
    showToast('操作失败，请稍后重试');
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

// 顶部间距由固定的二级筛选条下内边距（12）提供，内容滚动时在其下方裁切
.body {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 0 12px 12px;
}
</style>
