<template>
  <gtm-page title="每日重点工作" desc="聚焦当日需决策事项" :note="PAGE_UPDATE_NOTES.daily">
    <template #actions>
      <gtm-refresh-button :loading="refreshing" @refresh="handleRefresh" />
      <n-button v-if="SHOW_EXPORT" @click="exportVisible = true">
        <template #icon>
          <img :class="$style.exportIcon" :src="exportIcon" alt="" aria-hidden="true" />
        </template>
        导出报告
      </n-button>
    </template>

    <!-- 筛选区 -->
    <daily-filter
      v-model="daily.filter.value"
      :loading="refreshing"
      :can-switch-category="canSwitchCategory"
      @reset="handleReset"
      @query="handleQuery"
    />

    <!-- 工作总览（AI） -->
    <gtm-ai-summary
      v-if="SHOW_AI_SUMMARY"
      title="工作总览"
      :summary="daily.summary.data.value"
      :loading="daily.summary.loading.value"
      :error="daily.summary.error.value"
      @regenerate="daily.summary.run(daily.submitted.value)"
      @ask="askAi"
    />

    <!-- 核心指标 -->
    <core-metrics
      :data="daily.metrics.data.value"
      :loading="daily.metrics.loading.value"
      :error="daily.metrics.error.value"
      :period-label="periodLabel"
      @jump="goInspectionWithFilter"
      @retry="daily.metrics.run(daily.submitted.value)"
    />

    <!-- 价格违规概览 -->
    <violation-overview
      :data="daily.overview.data.value"
      :loading="daily.overview.loading.value"
      :error="daily.overview.error.value"
      :period-label="periodLabel"
      @jump="goInspection"
      @retry="daily.overview.run(daily.submitted.value)"
    />

    <!-- 重点产品销额·销量·均价 -->
    <key-products
      v-if="SHOW_KEY_PRODUCTS"
      :data="daily.keyProducts.data.value"
      :loading="daily.keyProducts.loading.value"
      :error="daily.keyProducts.error.value"
      :period-label="periodLabel"
      :show-trend="showKeyTrend"
      @add="keyProductVisible = true"
      @jump="goInspection"
      @retry="daily.reloadKeyProducts"
    />

    <!-- 我品价格预警 -->
    <price-warning-section
      :data="daily.warnings.data.value"
      :loading="daily.warnings.loading.value"
      :error="daily.warnings.error.value"
      :count-prefix="countPrefix"
      @jump="goInspection"
      @retry="daily.reloadWarnings"
      @detail="openOwnEvidence"
      @process="openProcess"
      @ignore="handleIgnore"
    />

    <!-- 竞品调价提醒 -->
    <competitor-adjust-section
      :data="daily.adjusts.data.value"
      :loading="daily.adjusts.loading.value"
      :error="daily.adjusts.error.value"
      :count-prefix="countPrefix"
      @jump="router.push({ name: GTM_ROUTES.competitor })"
      @retry="daily.adjusts.run(daily.submitted.value)"
      @detail="openCompetitorEvidence"
    />

    <!-- 竞品上新提醒（V1.1） -->
    <new-product-section
      v-if="SHOW_NEW_PRODUCTS"
      :data="daily.newProducts.data.value"
      :loading="daily.newProducts.loading.value"
      :error="daily.newProducts.error.value"
      :count-prefix="countPrefix"
      @jump="router.push({ name: GTM_ROUTES.launch })"
      @retry="daily.newProducts.run(daily.submitted.value)"
      @detail="openLaunchEncyclopedia"
    />
    <!-- 数据说明 -->
    <gtm-data-source page="daily" :info="daily.dataSource.data.value" :period-label="periodLabel" />
    <gtm-launch-encyclopedia-modal
      v-model:show="launchEncyclopediaVisible"
      :row="launchRow"
      @ask="handleAskLaunch"
    />

    <!-- 弹窗 -->
    <gtm-export-modal
      v-model:show="exportVisible"
      module-name="每日重点工作"
      module-key="daily"
      :filter="exportFilter"
    />
    <gtm-evidence-modal v-model:show="evidenceVisible" :query="evidenceQuery" @ask="askAi" />
    <gtm-process-modal v-model:show="processVisible" :record-id="processId" @success="daily.reloadWarnings" />
    <!-- 管理重点产品：与重点产品表现共用弹窗，每日重点工作最多 3 个 -->
    <manage-products-modal
      v-if="SHOW_KEY_PRODUCTS"
      v-model:show="keyProductVisible"
      :options="keyProductManage.options.value"
      :selected="keyProductNames"
      :max="keyProductManage.max"
      @confirm="handleKeyProductConfirm"
    />

  </gtm-page>
</template>

<script setup lang="ts">
/*
 * @Description: 每日重点工作：GTM 经理每日开屏第一入口，聚合 AI 总览 / 核心指标 / 违规概览 / 价格预警 / 竞品调价
 */
import { computed, onActivated, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { NButton, useMessage } from 'naive-ui';
import exportIcon from '@/assets/gtm/export.png';
import { useGtmStore } from '@chatbi/shared/store/modules/gtm';
import { useDailyWork } from '@chatbi/shared/composables/gtm/use-daily-work';
import { useKeyProductManage } from '@chatbi/shared/composables/gtm/use-key-product-manage';
import {
  ENABLE_PROCESS,
  GTM_ROUTES,
  GTM_TIPS,
  PAGE_UPDATE_NOTES,
  SHOW_AI_SUMMARY,
  SHOW_EXPORT,
  SHOW_KEY_PRODUCTS,
  SHOW_NEW_PRODUCTS,
} from '@chatbi/shared/constants/gtm';
import {
  getPeriodCountPrefix,
  getPeriodLabel,
} from '@chatbi/shared/utils/gtm-format';
import { dailyToInspectionFilter } from '@chatbi/shared/utils/gtm-filter';
import type { IDailyCompetitorAdjust, IEvidenceQuery, IPriceWarning } from '@chatbi/shared/types/gtm';
import type { ILaunchRow } from '@chatbi/shared/types/gtm-pages';
import GtmAiSummary from '@/components/gtm/gtm-ai-summary.vue';
import GtmDataSource from '@/components/gtm/gtm-data-source.vue';
import GtmEvidenceModal from '@/components/gtm/gtm-evidence-modal.vue';
import GtmExportModal from '@/components/gtm/gtm-export-modal.vue';
import GtmLaunchEncyclopediaModal from '@/components/gtm/gtm-launch-encyclopedia-modal.vue';
import GtmPage from '@/components/gtm/gtm-page.vue';
import GtmProcessModal from '@/components/gtm/gtm-process-modal.vue';
import GtmRefreshButton from '@/components/gtm/gtm-refresh-button.vue';
import { useGtmAsk } from '@/composables/use-gtm-ask';
import CompetitorAdjustSection from './competitor-adjust-section.vue';
import CoreMetrics from './core-metrics.vue';
import DailyFilter from './daily-filter.vue';
import ManageProductsModal from '@/components/gtm/gtm-manage-products-modal.vue';
import KeyProducts from './key-products.vue';
import NewProductSection from './new-product-section.vue';
import PriceWarningSection from './price-warning-section.vue';
import ViolationOverview from './violation-overview.vue';

defineOptions({ name: 'GtmDailyWork' });

const router = useRouter();
const message = useMessage();
const gtmStore = useGtmStore();
const { askAi } = useGtmAsk();
const daily = useDailyWork(gtmStore.defaultCategory);

// 刷新中
const refreshing = ref(false);
// 是否首次进入（keep-alive 激活时跳过重复加载）
let isFirstEnter = true;
// 导出弹窗
const exportVisible = ref(false);
// 证据链弹窗
const evidenceVisible = ref(false);
const evidenceQuery = ref<IEvidenceQuery | null>(null);
// 处理弹窗
const processVisible = ref(false);
const processId = ref('');

// 竞品百科弹窗（竞品上新提醒）
const launchEncyclopediaVisible = ref(false);
const launchRow = ref<ILaunchRow | null>(null);
// 重点产品型号弹窗
const keyProductVisible = ref(false);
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
    message.success('已更新重点产品');
    daily.reloadKeyProducts();
  } catch (error) {
    message.error('保存失败，请稍后重试');
  }
}
// 是否可切换品类（后端按登录人权限裁剪，与我品价格巡检共用筛选下拉接口）
const canSwitchCategory = computed(() => gtmStore.canSwitchCategory);
// 已提交筛选的周期文案
const periodLabel = computed(() => getPeriodLabel(daily.submitted.value.period));
// 重点产品趋势图：今日 / 昨日为单日周期，不显示
const showKeyTrend = computed(() => !['today', 'yesterday'].includes(daily.submitted.value.period.type));
// 统计前缀
const countPrefix = computed(() => getPeriodCountPrefix(daily.submitted.value.period));
// 导出携带的筛选条件
const exportFilter = computed(() => ({ ...daily.submitted.value }));

onMounted(() => {
  loadFilterOptions();
  handleQuery();
});

onActivated(() => {
  // 点击功能进入页面时刷新数据（保留已提交筛选）
  if (isFirstEnter) {
    isFirstEnter = false;
    return;
  }
  handleRefresh();
});

/**
 * 加载筛选下拉（品类/渠道），失败仅提示，不阻塞数据查询
 * @returns {Promise<void>} 完成
 */
async function loadFilterOptions(): Promise<void> {
  try {
    await gtmStore.loadFilterOptions();
  } catch (error) {
    message.error('筛选项加载失败，请刷新重试');
  }
}

/**
 * 查询
 * @returns {Promise<void>} 完成
 */
async function handleQuery(): Promise<void> {
  refreshing.value = true;
  await daily.query();
  refreshing.value = false;
}

/**
 * 重置
 * @returns {Promise<void>} 完成
 */
async function handleReset(): Promise<void> {
  refreshing.value = true;
  await daily.reset();
  refreshing.value = false;
}

/**
 * 刷新：保留已提交筛选，重查数据
 * @returns {Promise<void>} 完成
 */
async function handleRefresh(): Promise<void> {
  refreshing.value = true;
  await daily.loadAll();
  refreshing.value = false;
  if (daily.metrics.error.value) {
    message.error(GTM_TIPS.loadFailed);
  }
}

/**
 * 打开竞品百科
 * @param {ILaunchRow} row 竞品新品
 */
function openLaunchEncyclopedia(row: ILaunchRow): void {
  launchRow.value = row;
  launchEncyclopediaVisible.value = true;
}
/**
 * 竞品百科 AI 追问：带着竞品型号跳转对话框
 * @param {ILaunchRow} row 竞品新品
 */
function handleAskLaunch(row: ILaunchRow): void {
  launchEncyclopediaVisible.value = false;
  askAi(`请分析 ${row.brand} ${row.model} 这款竞品新品对我品的影响，包括销量冲击、价格带竞争和差异化建议`);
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
 * 查看我品预警证据链
 * @param {IPriceWarning} row 预警
 */
function openOwnEvidence(row: IPriceWarning): void {
  evidenceQuery.value = { scene: 'own', id: row.id, period: daily.submitted.value.period };
  evidenceVisible.value = true;
}

/**
 * 查看竞品证据链
 * @param {IDailyCompetitorAdjust} row 竞品记录
 */
function openCompetitorEvidence(row: IDailyCompetitorAdjust): void {
  // 与竞品价格监控明细一致：调用竞品证据链接口
  // 每日页来源固定传 source: 'daily'（竞品价格监控明细不传）
  evidenceQuery.value = { scene: 'competitor', id: row.id, period: daily.submitted.value.period, source: 'daily' };
  evidenceVisible.value = true;
}

/**
 * 打开价格异常处理
 * @param {IPriceWarning} row 预警
 */
function openProcess(row: IPriceWarning): void {
  // 后端暂未提供处理接口：先提示，不弹窗
  if (!ENABLE_PROCESS) {
    message.info(GTM_TIPS.processUnavailable);
    return;
  }
  processId.value = row.id;
  processVisible.value = true;
}



/**
 * 忽略预警
 * @param {IPriceWarning} row 预警
 * @returns {Promise<void>} 完成
 */
async function handleIgnore(row: IPriceWarning): Promise<void> {
  try {
    await daily.ignoreWarning(row.id);
    message.success('已忽略该预警');
  } catch (error) {
    message.error('操作失败，请稍后重试');
  }
}
</script>

<style module lang="less">
// 导出图标：42×42 的 3 倍图 → 14×14
.exportIcon {
  display: block;
  width: 14px;
  height: 14px;
}
</style>
