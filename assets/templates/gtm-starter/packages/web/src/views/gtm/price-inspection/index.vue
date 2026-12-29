<template>
  <gtm-page title="我品价格巡检" desc="按渠道巡检我品成交价格，AI智能识别违规风险" :note="PAGE_UPDATE_NOTES.inspection">
    <template #actions>
      <gtm-refresh-button :loading="refreshing" @refresh="handleRefresh" />
      <!-- 按钮顺序（Figma）：刷新 → 导出报告 → 底价维护 -->
      <n-button v-if="SHOW_EXPORT" @click="exportVisible = true">
        <template #icon>
          <img :class="$style.btnIcon" :src="exportIcon" alt="" aria-hidden="true" />
        </template>
        导出报告
      </n-button>
      <n-button v-if="SHOW_BASE_PRICE" @click="basePriceVisible = true">
        <template #icon>
          <img :class="$style.btnIcon" :src="fileCogIcon" alt="" aria-hidden="true" />
        </template>
        底价维护
      </n-button>
    </template>
    <!-- 状态判定规则（Figma 107:58386）：位于内容区顶部、筛选区上方 -->
    <div :class="$style.rules">
      <span :class="$style.rulesLabel">状态判定</span>
      <span v-for="item in WARN_LEVEL_RULES" :key="item.level" :class="$style.rule">
        <gtm-level-tag :level="item.level" />
        {{ item.rule }}
      </span>
    </div>

    <!-- 筛选区 -->
    <inspection-filter
      v-model="inspection.filter.value"
      :activities="inspection.activities.value"
      :channel-options="inspection.channelOptions.value"
      :category-tree="inspection.categoryTree.value"
      :color-options="inspection.colorOptions.value"
      :model-options="inspection.modelOptions.value"
      :shop-options="inspection.shopOptions.value"
      :model-loading="inspection.modelLoading.value"
      :shop-loading="inspection.shopLoading.value"
      :loading="refreshing"
      @reset="run(inspection.reset)"
      @query="run(inspection.query)"
      @create-activity="activityVisible = true"
      @search-model="inspection.searchModels"
      @search-shop="inspection.searchShops"
    />

    <!-- AI 总结 -->
    <gtm-ai-summary
      v-if="SHOW_AI_SUMMARY"
      title="我品价格巡检智能总结"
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
      :exporting="exporting"
      @retry="inspection.loadTable"
      @page="inspection.changePage"
      @page-size="inspection.changePageSize"
      @detail="openEvidence"
      @process="openProcess"
      @ignore="handleIgnore"
      @export="handleExport"
    />

    <!-- 数据说明 -->
    <gtm-data-source page="inspection" :info="inspection.dataSource.data.value" :period-label="periodLabel" />

    <!-- 弹窗 -->
    <base-price-modal v-if="SHOW_BASE_PRICE" v-model:show="basePriceVisible" @changed="inspection.loadTable" />
    <activity-modal
      v-model:show="activityVisible"
      :category-tree="inspection.categoryTree.value"
      @success="handleActivityCreated"
    />
    <gtm-export-modal
      v-model:show="exportVisible"
      module-name="我品价格巡检"
      module-key="inspection"
      :filter="exportFilter"
    />
    <gtm-evidence-modal v-model:show="evidenceVisible" :query="evidenceQuery" @ask="askAi" />
    <gtm-process-modal v-model:show="processVisible" :record-id="processId" @success="inspection.loadTable" />
  </gtm-page>
</template>

<script setup lang="ts">
/*
 * @Description: 我品价格巡检：四大渠道价格合规巡检、AI 风险总结、底价维护、活动筛查、证据链与处理闭环
 */
import { checkExportRows } from '@chatbi/shared/utils/gtm-data/export';
import { computed, onActivated, onMounted, ref } from 'vue';
import { NButton, useMessage } from 'naive-ui';
import exportIcon from '@/assets/gtm/export.png';
import fileCogIcon from '@/assets/gtm/file-cog.png';
import { useGtmStore } from '@chatbi/shared/store/modules/gtm';
import { usePriceInspection } from '@chatbi/shared/composables/gtm/use-price-inspection';
import {
  ENABLE_PROCESS,
  exportOverLimitTip,
  GTM_TIPS,
  PAGE_UPDATE_NOTES,
  SHOW_AI_SUMMARY,
  SHOW_BASE_PRICE,
  SHOW_EXPORT,
  WARN_LEVEL_RULES,
} from '@chatbi/shared/constants/gtm';
import { getInspectionExportRowsApi } from '@chatbi/shared/api/gtm';
import { getHttpStatus } from '@chatbi/shared/api/gtm/request';
import { buildInspectionExportSheets } from '@chatbi/shared/utils/gtm-export-detail';
import { getExportDateTag, getPeriodLabel } from '@chatbi/shared/utils/gtm-format';
import type { IActivity, IEvidenceQuery, IInspectionRow } from '@chatbi/shared/types/gtm';
import GtmAiSummary from '@/components/gtm/gtm-ai-summary.vue';
import GtmDataSource from '@/components/gtm/gtm-data-source.vue';
import GtmEvidenceModal from '@/components/gtm/gtm-evidence-modal.vue';
import GtmExportModal from '@/components/gtm/gtm-export-modal.vue';
import GtmLevelTag from '@/components/gtm/gtm-level-tag.vue';
import GtmPage from '@/components/gtm/gtm-page.vue';
import GtmProcessModal from '@/components/gtm/gtm-process-modal.vue';
import GtmRefreshButton from '@/components/gtm/gtm-refresh-button.vue';
import { useGtmAsk } from '@/composables/use-gtm-ask';
import { downloadXlsx } from '@/utils/gtm-xlsx';
import ActivityModal from './activity-modal.vue';
import BasePriceModal from './base-price-modal.vue';
import InspectionFilter from './inspection-filter.vue';
import InspectionTable from './inspection-table.vue';

defineOptions({ name: 'GtmPriceInspection' });

const message = useMessage();
const gtmStore = useGtmStore();
const { askAi } = useGtmAsk();
const inspection = usePriceInspection();

// 刷新中
const refreshing = ref(false);
// 导出明细中
const exporting = ref(false);
// 是否首次进入
let isFirstEnter = true;
// 弹窗显隐
const basePriceVisible = ref(false);
const activityVisible = ref(false);
const exportVisible = ref(false);
const evidenceVisible = ref(false);
const processVisible = ref(false);
// 证据链查询
const evidenceQuery = ref<IEvidenceQuery | null>(null);
// 处理记录
const processId = ref('');

// 统计周期文案
const periodLabel = computed(() => getPeriodLabel(inspection.submitted.value.period));
// 导出筛选
const exportFilter = computed(() => ({ ...inspection.submitted.value }));

onMounted(() => {
  run(inspection.init);
});

onActivated(() => {
  if (isFirstEnter) {
    isFirstEnter = false;
    return;
  }
  // 从每日重点工作跳转携带了筛选项：应用后重新查询，否则仅刷新
  const pending = gtmStore.consumePendingInspectionFilter();
  if (Object.keys(pending).length) {
    run(() => inspection.applyFilter(pending));
    return;
  }
  handleRefresh();
});

/**
 * 包装查询动作的 loading
 * @param {() => Promise<void>} action 动作
 * @returns {Promise<void>} 完成
 */
async function run(action: () => Promise<void>): Promise<void> {
  refreshing.value = true;
  await action();
  refreshing.value = false;
}

/**
 * 刷新：保留筛选、页码
 * @returns {Promise<void>} 完成
 */
function handleRefresh(): Promise<void> {
  return run(inspection.loadAll);
}

/**
 * 导出明细：拉取所选筛选范围内的全部明细，一次导出「修改前」「修改后」两个 sheet
 * @returns {Promise<void>} 完成
 */
async function handleExport(): Promise<void> {
  if (exporting.value) {
    return;
  }
  exporting.value = true;
  try {
    const { rows, truncated, total } = await getInspectionExportRowsApi(inspection.submitted.value);
    // 无数据不生成文件；超过单次导出上限提示缩小范围（PRD 5.1.4.4）
    const tip = truncated ? exportOverLimitTip(total) : checkExportRows(rows.length);
    if (tip) {
      message.warning(tip);
      return;
    }
    await downloadXlsx(
      `我品价格巡检_明细_${getExportDateTag(inspection.submitted.value.period)}`,
      buildInspectionExportSheets(rows),
    );
    message.success(`已导出 ${rows.length} 条明细`);
  } catch (error) {
    message.error(error instanceof Error ? error.message : '导出失败，请稍后重试');
  } finally {
    exporting.value = false;
  }
}

/**
 * 查看证据链
 * @param {IInspectionRow} row 巡检记录
 */
function openEvidence(row: IInspectionRow): void {
  evidenceQuery.value = { scene: 'own', id: row.id, period: inspection.submitted.value.period };
  evidenceVisible.value = true;
}

/**
 * 发起处理
 * @param {IInspectionRow} row 巡检记录
 */
function openProcess(row: IInspectionRow): void {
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
 * @param {IInspectionRow} row 巡检记录
 * @returns {Promise<void>} 完成
 */
async function handleIgnore(row: IInspectionRow): Promise<void> {
  try {
    await inspection.ignore(row.id);
    message.success('已忽略该预警');
  } catch (error) {
    // 409：该预警已忽略或当前无需处理（列表已刷新）；其余按后端提示展示
    if (getHttpStatus(error) === 409) {
      message.warning('该预警已被忽略或当前无需处理');
    } else {
      message.error(error instanceof Error ? error.message : '操作失败，请稍后重试');
    }
  }
}

/**
 * 活动创建成功：刷新活动下拉并选中
 * @param {IActivity} activity 活动
 * @returns {Promise<void>} 完成
 */
async function handleActivityCreated(activity: IActivity): Promise<void> {
  await inspection.loadActivities();
  inspection.filter.value = { ...inspection.filter.value, activityId: activity.id };
}
</script>

<style module lang="less">
// 按钮图标（导出 / 底价维护）：42×42 的 3 倍图 → 14×14
.btnIcon {
  display: block;
  width: 14px;
  height: 14px;
}

// 状态判定（Figma 107:58386）：内边距 8 24 / 间距 16 / 圆角 8 / 浅青色向右渐隐背景
.rules {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px;
  padding: 8px 24px;
  font-size: @gtm-font-12;
  line-height: 20px;
  color: @gtm-text-2;
  background: linear-gradient(90deg, rgba(236, 248, 248, 1) 0%, rgba(236, 248, 248, 0) 100%);
  border-radius: @gtm-radius-8;
}

// 标题：14px 加粗 / 行高 22 / text-1
.rulesLabel {
  font-size: @gtm-font-14;
  font-weight: 600;
  line-height: 22px;
  color: @gtm-text-1;
}

// 单条规则：标签与文案间距 8
.rule {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
</style>
