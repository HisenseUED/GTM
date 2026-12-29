<template>
  <gtm-page title="竞品价格监控" desc="追踪重点竞品价格变化，AI智能分析价差与销量影响" :note="PAGE_UPDATE_NOTES.competitor">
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
    <competitor-filter
      v-model="monitor.filter.value"
      :brand-options="monitor.brandOptions.value"
      :color-options="monitor.colorOptions.value"
      :own-model-options="monitor.ownModelOptions.value"
      :competitor-model-options="monitor.competitorModelOptions.value"
      :own-model-loading="monitor.ownModelLoading.value"
      :competitor-model-loading="monitor.competitorModelLoading.value"
      :loading="refreshing"
      :can-switch-category="canSwitchCategory"
      @reset="run(monitor.reset)"
      @query="run(monitor.query)"
      @search-own="monitor.searchOwnModels"
      @search-competitor="monitor.searchCompetitorModels"
    />

    <!-- AI 总结 -->
    <gtm-ai-summary
      v-if="SHOW_AI_SUMMARY"
      title="AI总结与建议"
      :summary="monitor.summary.data.value"
      :loading="monitor.summary.loading.value"
      :error="monitor.summary.error.value"
      @regenerate="monitor.regenerateSummary"
      @ask="askAi"
    />

    <!-- 价格监控明细 -->
    <gtm-section title="竞品价格监控明细" marked>
      <!-- 当前数据日期：今日/昨日模式列表带 dayDt，避免把旧数据当成今天的 -->
      <template #extra>
        <span v-if="dataDate" :class="$style.dataDate">当前数据日期：{{ dataDate }}</span>
        <!-- V1.0 小版本：导出明细（所选筛选范围内全部明细） -->
        <n-button :loading="exportingDetail" :disabled="!monitor.table.data.value?.total" @click="handleExportDetail">
          <template #icon>
            <icon-download :size="14" />
          </template>
          导出
        </n-button>
      </template>
      <gtm-state :loading="monitor.table.loading.value" :error="monitor.table.error.value" @retry="run(monitor.query)">
        <n-data-table
          :columns="columns"
          :data="monitor.table.data.value?.list || []"
          :row-key="(row: ICompetitorAdjust) => row.id"
          :row-class-name="getRowClass"
          :scroll-x="1190 + (hasColor ? 140 : 0)"
          :theme-overrides="TABLE_EMPTY_OVERRIDES"
          size="small"
        >
          <!-- 表格空状态（与我品价格预警一致：保留表头，表格内高 110） -->
          <template #empty>
            <gtm-empty :class="$style.tableEmpty" />
          </template>
        </n-data-table>
      </gtm-state>
      <div v-if="monitor.table.data.value?.total" :class="$style.pager">
        <n-pagination
          :page="monitor.pageNum.value"
          :page-size="monitor.pageSize.value"
          :item-count="monitor.table.data.value.total"
          :page-sizes="PAGE_SIZES"
          show-size-picker
          show-quick-jumper
          @update:page="monitor.changePage"
          @update:page-size="monitor.changePageSize"
        >
          <template #prefix>共 {{ monitor.table.data.value.total }} 条</template>
        </n-pagination>
      </div>
    </gtm-section>

    <!-- 数据说明 -->
    <gtm-data-source page="competitor" :info="monitor.dataSource.data.value" :period-label="periodLabel" />

    <!-- 弹窗 -->
    <gtm-export-modal
      v-model:show="exportVisible"
      module-name="竞品价格监控"
      module-key="competitor"
      :filter="exportFilter"
    />
    <gtm-evidence-modal v-model:show="evidenceVisible" :query="evidenceQuery" @ask="askAi" />
    <gtm-price-detail-modal
      v-model:show="priceDetailVisible"
      :row="priceDetailRow"
      :period="monitor.submitted.value.period"
    />
  </gtm-page>
</template>

<script setup lang="ts">
/*
 * @Description: 竞品价格监控：我品与竞品多维价格对标、AI 价差分析、证据链与周期价格明细
 */
import { checkExportRows } from '@chatbi/shared/utils/gtm-data/export';
import { computed, onActivated, onMounted, ref, useCssModule } from 'vue';
import { NButton, NDataTable, NPagination, useMessage } from 'naive-ui';
import { IconDownload } from '@arco-design/web-vue/es/icon';
import exportIcon from '@/assets/gtm/export.png';
import { useGtmStore } from '@chatbi/shared/store/modules/gtm';
import { useCompetitorMonitor } from '@chatbi/shared/composables/gtm/use-competitor-monitor';
import { getCompetitorExportRowsApi } from '@chatbi/shared/api/gtm';
import { exportOverLimitTip, PAGE_SIZES, PAGE_UPDATE_NOTES, SHOW_AI_SUMMARY, SHOW_EXPORT } from '@chatbi/shared/constants/gtm';
import { buildCompetitorExportSheet } from '@chatbi/shared/utils/gtm-export-detail';
import { getExportDateTag, getPeriodLabel, isPriceDetailExport, isRangePeriod } from '@chatbi/shared/utils/gtm-format';
import type { ICompetitorAdjust, IEvidenceQuery } from '@chatbi/shared/types/gtm';
import { downloadXlsx } from '@/utils/gtm-xlsx';
import GtmAiSummary from '@/components/gtm/gtm-ai-summary.vue';
import GtmDataSource from '@/components/gtm/gtm-data-source.vue';
import GtmEmpty from '@/components/gtm/gtm-empty.vue';
import { TABLE_EMPTY_OVERRIDES } from '@/hooks/use-gtm-theme';
import GtmEvidenceModal from '@/components/gtm/gtm-evidence-modal.vue';
import GtmExportModal from '@/components/gtm/gtm-export-modal.vue';
import GtmPage from '@/components/gtm/gtm-page.vue';
import GtmPriceDetailModal from '@/components/gtm/gtm-price-detail-modal.vue';
import GtmRefreshButton from '@/components/gtm/gtm-refresh-button.vue';
import GtmSection from '@/components/gtm/gtm-section.vue';
import GtmState from '@/components/gtm/gtm-state.vue';
import { useGtmAsk } from '@/composables/use-gtm-ask';
import { exportCompetitorPriceDetailApi } from '@chatbi/shared/api/gtm';
import { downloadBlob } from '@chatbi/shared/utils/gtm-download';
import { buildMonitorColumns } from './competitor-columns';
import CompetitorFilter from './competitor-filter.vue';

defineOptions({ name: 'GtmCompetitorMonitor' });

const style = useCssModule();
const gtmStore = useGtmStore();
const message = useMessage();
const { askAi } = useGtmAsk();
const monitor = useCompetitorMonitor(gtmStore.defaultCategory);

// 刷新中
const refreshing = ref(false);
// 是否首次进入
let isFirstEnter = true;
// 弹窗
const exportVisible = ref(false);
const evidenceVisible = ref(false);
const evidenceQuery = ref<IEvidenceQuery | null>(null);
const priceDetailVisible = ref(false);
const priceDetailRow = ref<ICompetitorAdjust | null>(null);
// 价格明细 Excel 导出中
const exportingPriceDetail = ref(false);
// 导出明细中
const exportingDetail = ref(false);

// 是否可跨品类（后端按登录人权限裁剪，与我品价格巡检共用筛选下拉接口）
const canSwitchCategory = computed(() => gtmStore.canSwitchCategory);
// 是否区间周期（字段随时间周期变化）
const isPeriod = computed(() => isRangePeriod(monitor.submitted.value.period));
// 统计周期
const periodLabel = computed(() => getPeriodLabel(monitor.submitted.value.period));
// 导出筛选
const exportFilter = computed(() => ({ ...monitor.submitted.value }));
// 当页是否有带颜色的行（冰箱品类）：有则表格增加「颜色」列
const hasColor = computed(() => (monitor.table.data.value?.list || []).some((row) => !!row.color));
// 表格列：今日/昨日与周期模式两套互斥
const columns = computed(() =>
  buildMonitorColumns({
    isPeriod: isPeriod.value,
    hasColor: hasColor.value,
    linkClass: style.link,
    actionsClass: style.actions,
    titleClass: style.tipTitle,
    onDetail: openEvidence,
    onPriceDetail: openPriceDetail,
  }),
);
// 当前数据日期（取列表首行 dayDt，周期模式为 null 时不展示）
const dataDate = computed(() => monitor.table.data.value?.list.find((item) => item.dayDt)?.dayDt || '');

/**
 * 波动幅度超过阈值的行红色高亮
 * @param {ICompetitorAdjust} row 竞品记录
 * @returns {string} 行样式类
 */
function getRowClass(row: ICompetitorAdjust): string {
  // 设计稿 V1.1 明细行不做整行底色高亮
  return row.id === '' ? style.abnormalRow : '';
}

onMounted(() => {
  loadFilterOptions();
  run(monitor.query);
});

onActivated(() => {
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
 * 包装查询 loading
 * @param {() => Promise<void>} action 动作
 * @returns {Promise<void>} 完成
 */
async function run(action: () => Promise<void>): Promise<void> {
  refreshing.value = true;
  await action();
  refreshing.value = false;
}

/**
 * 刷新：保留已提交筛选
 * @returns {Promise<void>} 完成
 */
function handleRefresh(): Promise<void> {
  return run(monitor.loadAll);
}

/**
 * 查看证据链
 * @param {ICompetitorAdjust} row 竞品记录
 */
function openEvidence(row: ICompetitorAdjust): void {
  evidenceQuery.value = { scene: 'competitor', id: row.id, period: monitor.submitted.value.period };
  evidenceVisible.value = true;
}

/**
 * 导出明细：拉取所选筛选范围内的全部明细，列与当前模式一致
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
      message.warning(tip);
      return;
    }
    await downloadXlsx(`竞品价格监控_明细_${getExportDateTag(monitor.submitted.value.period)}`, [
      buildCompetitorExportSheet(list),
    ]);
    message.success(`已导出 ${list.length} 条明细`);
  } catch (error) {
    message.error(error instanceof Error ? error.message : '导出失败，请稍后重试');
  } finally {
    exportingDetail.value = false;
  }
}

/**
 * 查看价格明细：所选周期 30 天及以内弹窗展示，超过 30 天下载 Excel
 * @param {ICompetitorAdjust} row 竞品记录
 * @returns {Promise<void>} 完成
 */
async function openPriceDetail(row: ICompetitorAdjust): Promise<void> {
  const { period } = monitor.submitted.value;
  if (!isPriceDetailExport(period)) {
    priceDetailRow.value = row;
    priceDetailVisible.value = true;
    return;
  }
  // 防重复点击：导出进行中不再发起
  if (exportingPriceDetail.value) {
    return;
  }
  exportingPriceDetail.value = true;
  const loadingMsg = message.loading('所选时间超过 30 天，正在下载价格明细 Excel...', { duration: 0 });
  try {
    // 后端生成文件，文件名取自 Content-Disposition（缺失时兜底）
    const { blob, fileName } = await exportCompetitorPriceDetailApi(row, period);
    downloadBlob(blob, fileName || `竞品价格明细_${row.model}.xlsx`);
    message.success('价格明细已下载');
  } catch (error) {
    message.error(error instanceof Error && error.message ? error.message : '价格明细导出失败，请稍后重试');
  } finally {
    loadingMsg.destroy();
    exportingPriceDetail.value = false;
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

.link {
  color: @gtm-primary;
}

.actions {
  display: flex;
  gap: 12px;
}

.pager {
  display: flex;
  justify-content: flex-end;
}

// 波动幅度超阈值行高亮：使用不透明色，避免固定列在横向滚动时透出底层内容
.abnormalRow td {
  background: @gtm-danger-bg-light !important;
}

// 当前数据日期提示：12px 次要文字
.dataDate {
  font-size: @gtm-font-12;
  color: @gtm-text-3;
}

// 带悬浮说明的列头：文字与问号图标间距 4
.tipTitle {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

// 表格空状态固定高 110（设计稿），内边距由 TABLE_EMPTY_OVERRIDES 置 0
.tableEmpty {
  height: 110px;
  padding: 0;
}
</style>
