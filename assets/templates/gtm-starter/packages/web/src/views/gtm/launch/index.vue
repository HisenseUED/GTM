<template>
  <gtm-page title="竞品上新提醒" desc="竞品新品上架监测与卖点对标，辅助GTM快速响应市场变化">
    <template #actions>
      <gtm-refresh-button :loading="refreshing" @refresh="handleRefresh" />
      <n-button v-if="SHOW_EXPORT" @click="exportVisible = true">
        <template #icon>
          <img :class="$style.btnIcon" :src="exportIcon" alt="" aria-hidden="true" />
        </template>
        导出报告
      </n-button>
    </template>
    <!-- 筛选区 -->
    <launch-filter
      v-model="launch.filter.value"
      :loading="refreshing"
      @reset="run(launch.reset)"
      @query="run(launch.query)"
    />
    <!-- AI 总结与建议 -->
    <gtm-ai-summary
      v-if="SHOW_AI_SUMMARY"
      title="AI总结与建议"
      :summary="launch.summary.data.value"
      :loading="launch.summary.loading.value"
      :error="launch.summary.error.value"
      @regenerate="launch.regenerateSummary"
      @ask="askAi"
    />
    <!-- 竞品上新明细 -->
    <launch-table
      :data="launch.list.data.value"
      :loading="launch.list.loading.value"
      :error="launch.list.error.value"
      :page-num="launch.pageNum.value"
      :page-size="launch.pageSize.value"
      @retry="launch.loadAll"
      @page="launch.changePage"
      @page-size="launch.changePageSize"
      :exporting="exportingDetail"
      @detail="openEncyclopedia"
      @export="handleExportDetail"
    />
    <!-- 数据说明 -->
    <gtm-data-source :info="launch.dataSource.data.value" :period-label="periodLabel" />
    <!-- 弹窗 -->
    <gtm-launch-encyclopedia-modal v-model:show="encyclopediaVisible" :row="currentRow" @ask="handleAskRow" />
    <gtm-export-modal
      v-model:show="exportVisible"
      module-name="竞品上新提醒"
      module-key="launch"
      :filter="exportFilter"
    />
  </gtm-page>
</template>
<script setup lang="ts">
/*
 * @Description: 竞品上新提醒（V1.1 新增）：筛选（品类 / 细分 / 渠道 / 品牌 / 上市日期）、AI 总结与建议、竞品上新明细、竞品百科
 */
import { computed, onActivated, onMounted, ref } from 'vue';
import { NButton, useMessage } from 'naive-ui';
import exportIcon from '@/assets/gtm/export.png';
import dayjs from 'dayjs';
import { getLaunchListApi } from '@chatbi/shared/api/gtm';
import { useLaunch } from '@chatbi/shared/composables/gtm/use-launch';
import { checkExportRows } from '@chatbi/shared/utils/gtm-data/export';
import { EXPORT_MAX_ROWS, GTM_TIPS, SHOW_AI_SUMMARY, SHOW_EXPORT } from '@chatbi/shared/constants/gtm';
import { downloadCsvRows } from '@chatbi/shared/utils/gtm-data/export';
import { buildLaunchDetailTable } from '@chatbi/shared/utils/gtm-data/launch-detail';
import { useGtmStore } from '@chatbi/shared/store/modules/gtm';
import type { ILaunchRow, LaunchDateRange } from '@chatbi/shared/types/gtm-pages';
import GtmAiSummary from '@/components/gtm/gtm-ai-summary.vue';
import GtmDataSource from '@/components/gtm/gtm-data-source.vue';
import GtmExportModal from '@/components/gtm/gtm-export-modal.vue';
import GtmPage from '@/components/gtm/gtm-page.vue';
import GtmRefreshButton from '@/components/gtm/gtm-refresh-button.vue';
import { useGtmAsk } from '@/composables/use-gtm-ask';
import GtmLaunchEncyclopediaModal from '@/components/gtm/gtm-launch-encyclopedia-modal.vue';
import LaunchFilter from './launch-filter.vue';
import LaunchTable from './launch-table.vue';
defineOptions({ name: 'GtmLaunch' });
const DATE_LABEL: Record<LaunchDateRange, string> = {
  today: '今日',
  yesterday: '昨日',
  '7d': '近7日',
  '30d': '近30天',
  custom: '自定义',
};
const message = useMessage();
const gtmStore = useGtmStore();
const { askAi } = useGtmAsk();
const launch = useLaunch(gtmStore.defaultCategory);
// 明细导出中
const exportingDetail = ref(false);

/**
 * 导出竞品上新明细：按已提交筛选拉取全部明细，列与表格一致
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
      message.warning(tip);
      return;
    }
    const { headers, rows } = buildLaunchDetailTable(list);
    downloadCsvRows(`竞品上新提醒-明细-${dayjs().format('YYYYMMDD')}.csv`, headers, rows);
    message.success(`已导出 ${list.length} 条明细`);
  } catch (error) {
    message.error(GTM_TIPS.exportFailed);
  } finally {
    exportingDetail.value = false;
  }
}
const refreshing = ref(false);
const exportVisible = ref(false);
const encyclopediaVisible = ref(false);
const currentRow = ref<ILaunchRow | null>(null);
// 是否首次进入（keep-alive 激活时跳过重复加载）
let isFirstEnter = true;
// 统计周期：按已提交的上市日期
const periodLabel = computed(() => DATE_LABEL[launch.submitted.value.dateRange]);
// 导出报告携带的筛选条件
const exportFilter = computed(() => ({ ...launch.submitted.value }));
onMounted(() => run(launch.query));
onActivated(() => {
  // 点击功能进入页面时刷新数据（保留已提交筛选）
  if (isFirstEnter) {
    isFirstEnter = false;
    return;
  }
  handleRefresh();
});
/**
 * 执行带 loading 的操作
 * @param {() => Promise<void>} task 任务
 * @returns {Promise<void>} 完成
 */
async function run(task: () => Promise<void>): Promise<void> {
  refreshing.value = true;
  try {
    await task();
  } finally {
    refreshing.value = false;
  }
}
/**
 * 刷新：保留已提交筛选
 * @returns {Promise<void>} 完成
 */
async function handleRefresh(): Promise<void> {
  await run(launch.loadAll);
  if (launch.list.error.value) {
    message.error(GTM_TIPS.loadFailed);
  }
}
/**
 * 打开竞品百科
 * @param {ILaunchRow} row 竞品
 */
function openEncyclopedia(row: ILaunchRow): void {
  currentRow.value = row;
  encyclopediaVisible.value = true;
}
/**
 * 竞品百科 AI 追问：带着竞品型号跳转对话框
 * @param {ILaunchRow} row 竞品
 */
function handleAskRow(row: ILaunchRow): void {
  encyclopediaVisible.value = false;
  askAi(`请分析 ${row.brand} ${row.model} 这款竞品新品对我品的影响，包括销量冲击、价格带竞争和差异化建议`);
}
</script>
<style module lang="less">
// 导出图标：42×42 的 3 倍图 → 14×14
.btnIcon {
  display: block;
  width: 14px;
  height: 14px;
}
</style>
