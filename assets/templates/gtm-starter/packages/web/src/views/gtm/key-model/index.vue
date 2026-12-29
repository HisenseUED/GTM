<template>
  <gtm-page title="重点产品表现" desc="聚焦核心产品的销量、价格与份额表现，AI智能归因分析">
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
    <key-model-filter
      v-model="keyModel.filter.value"
      :model-count="keyModel.selection.value.length"
      :loading="refreshing"
      @reset="run(keyModel.reset)"
      @query="run(keyModel.query)"
      @manage="manageVisible = true"
    />
    <!-- AI 智能归因分析 -->
    <gtm-ai-summary
      v-if="SHOW_AI_SUMMARY"
      title="AI智能归因分析"
      :summary="keyModel.summary.data.value"
      :loading="keyModel.summary.loading.value"
      :error="keyModel.summary.error.value"
      @regenerate="keyModel.regenerateSummary"
      @ask="askAi"
    />
    <!-- 重点产品明细 -->
    <key-model-table
      :list="keyModel.table.data.value?.list || []"
      :model-count="keyModel.selection.value.length"
      :period-mode="keyModel.submitted.value.periodMode"
      :loading="keyModel.table.loading.value"
      :error="keyModel.table.error.value"
      @retry="keyModel.table.run(keyModel.submitted.value)"
    />
    <!-- 数据说明 -->
    <gtm-data-source :info="keyModel.dataSource.data.value" :period-label="periodLabel" />
    <!-- 弹窗 -->
    <manage-modal
      v-model:show="manageVisible"
      :options="keyModel.modelOptions.value"
      :selected="keyModel.selection.value"
      @confirm="handleSaveSelection"
    />
    <gtm-export-modal
      v-model:show="exportVisible"
      module-name="重点产品表现"
      module-key="keyModel"
      :filter="exportFilter"
    />
  </gtm-page>
</template>
<script setup lang="ts">
/*
 * @Description: 重点产品表现（V1.1 新增）：筛选（渠道 / 核心分类 / 周月周期）、管理重点产品、AI 智能归因分析、重点产品明细
 */
import { computed, onActivated, onMounted, ref } from 'vue';
import { NButton, useMessage } from 'naive-ui';
import exportIcon from '@/assets/gtm/export.png';
import { useKeyModel } from '@chatbi/shared/composables/gtm/use-key-model';
import { GTM_TIPS, SHOW_AI_SUMMARY, SHOW_EXPORT } from '@chatbi/shared/constants/gtm';
import { getKeyModelPeriodOptions } from '@chatbi/shared/api/gtm';
import GtmAiSummary from '@/components/gtm/gtm-ai-summary.vue';
import GtmDataSource from '@/components/gtm/gtm-data-source.vue';
import GtmExportModal from '@/components/gtm/gtm-export-modal.vue';
import GtmPage from '@/components/gtm/gtm-page.vue';
import GtmRefreshButton from '@/components/gtm/gtm-refresh-button.vue';
import { useGtmAsk } from '@/composables/use-gtm-ask';
import KeyModelFilter from './key-model-filter.vue';
import KeyModelTable from './key-model-table.vue';
import ManageModal from '@/components/gtm/gtm-manage-products-modal.vue';
defineOptions({ name: 'GtmKeyModel' });
const message = useMessage();
const { askAi } = useGtmAsk();
const keyModel = useKeyModel();
const refreshing = ref(false);
const manageVisible = ref(false);
const exportVisible = ref(false);
// 是否首次进入（keep-alive 激活时跳过重复加载）
let isFirstEnter = true;
// 统计周期文案（已提交筛选对应的周期）
const periodLabel = computed(() => {
  const { periodMode, period } = keyModel.submitted.value;
  return getKeyModelPeriodOptions(periodMode).find((item) => item.value === period)?.label || '';
});
// 导出报告携带的筛选条件
const exportFilter = computed(() => ({ ...keyModel.submitted.value }));
onMounted(async () => {
  await keyModel.loadSelection();
  run(keyModel.query);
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
  await run(keyModel.loadAll);
  if (keyModel.table.error.value) {
    message.error(GTM_TIPS.loadFailed);
  }
}
/**
 * 保存已选重点产品并刷新
 * @param {string[]} models 型号名
 * @returns {Promise<void>} 完成
 */
async function handleSaveSelection(models: string[]): Promise<void> {
  try {
    await run(() => keyModel.saveSelection(models));
    message.success('已更新重点产品');
  } catch (error) {
    message.error('保存失败，请稍后重试');
  }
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
