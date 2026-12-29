<template>
  <gtm-section
    title="我品价格预警"
    :desc="`严重等级预警明细 · ${countPrefix} ${data?.total ?? 0} 条${truncatedText}`"
    filled
  >
    <template #extra>
      <!-- 各等级数量：等级标签 + 数量 -->
      <span :class="$style.stat">
        <gtm-level-tag level="serious" :count="data?.stat.serious ?? 0" />
        <gtm-level-tag level="urgent" :count="data?.stat.urgent ?? 0" />
        <gtm-level-tag level="normal" :count="data?.stat.normal ?? 0" />
      </span>
      <view-all-button @click="emit('jump')" />
    </template>
    <gtm-state :loading="loading" :error="error" @retry="emit('retry')">
      <n-data-table
        :columns="columns"
        :data="data?.list || []"
        :row-key="(row: IPriceWarning) => row.id"
        :scroll-x="1250"
        :max-height="TABLE_MAX_HEIGHT"
        :class="$style.table"
        :theme-overrides="TABLE_EMPTY_OVERRIDES"
        size="small"
      >
        <!-- 表格空状态（Figma 117:72591：高 110 / 图标与文案间距 4） -->
        <template #empty>
          <gtm-empty :class="$style.tableEmpty" />
        </template>
      </n-data-table>
    </gtm-state>
  </gtm-section>
</template>

<script setup lang="ts">
/*
 * @Description: 我品价格预警（每日重点工作）：全部展示，表格限高 400 超出滚动，等级优先 → 触发时间倒序
 */
import { computed, h } from 'vue';
import { NDataTable } from 'naive-ui';
import type { DataTableColumns } from 'naive-ui';
import { TABLE_MAX_HEIGHT } from '@chatbi/shared/constants/gtm';
import { formatTime } from '@chatbi/shared/utils/gtm-format';
import type { IPriceWarning } from '@chatbi/shared/types/gtm';
import type { IPriceWarningResult } from '@chatbi/shared/api/gtm';
import GtmEmpty from '@/components/gtm/gtm-empty.vue';
import GtmLevelTag from '@/components/gtm/gtm-level-tag.vue';
import { TABLE_EMPTY_OVERRIDES } from '@/hooks/use-gtm-theme';
import GtmProcessTag from '@/components/gtm/gtm-process-tag.vue';
import GtmRowActions from '@/components/gtm/gtm-row-actions.vue';
import GtmSection from '@/components/gtm/gtm-section.vue';
import GtmState from '@/components/gtm/gtm-state.vue';
import ViewAllButton from './view-all-button.vue';

interface Props {
  data: IPriceWarningResult | null; // 预警结果
  loading: boolean; // 加载中
  error: string; // 错误
  countPrefix: string; // 统计前缀（今日共/近7日共/共）
}

const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'jump'): void;
  (e: 'retry'): void;
  (e: 'detail', row: IPriceWarning): void;
  (e: 'process', row: IPriceWarning): void;
  (e: 'ignore', row: IPriceWarning): void;
}>();

// 后端仅返回严重级 Top N，总数超出展示条数时的提示
const truncatedText = computed(() => {
  const shown = props.data?.list.length ?? 0;
  return props.data && props.data.total > shown ? `，展示前 ${shown} 条` : '';
});

// 表格列
const columns: DataTableColumns<IPriceWarning> = [
  { title: '预警等级', key: 'level', width: 90, render: (row) => h(GtmLevelTag, { level: row.level }) },
  { title: '型号', key: 'model', width: 110, ellipsis: { tooltip: true } },
  { title: 'SKU', key: 'sku', width: 150, ellipsis: { tooltip: true } },
  { title: '渠道', key: 'channel', width: 80, ellipsis: { tooltip: true } },
  { title: '异常描述', key: 'description', minWidth: 260, ellipsis: { tooltip: true } },
  {
    title: '触发时间',
    key: 'triggerTime',
    width: 90,
    ellipsis: { tooltip: true },
    render: (row) => formatTime(row.triggerTime, 'HH:mm'),
  },
  { title: '处理状态', key: 'status', width: 100, render: (row) => h(GtmProcessTag, { status: row.status }) },
  {
    title: '操作',
    key: 'actions',
    width: 150,
    fixed: 'right',
    render: (row) =>
      h(GtmRowActions, {
        status: row.status,
        onDetail: () => emit('detail', row),
        onProcess: () => emit('process', row),
        onIgnore: () => emit('ignore', row),
      }),
  },
];
</script>

<style module lang="less">
// 等级数量标签组：标签间距 8
.stat {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

// 表格整体白底（n-data-table 空状态区域默认透明，会露出灰底卡片）
.table {
  overflow: hidden;
  background: @gtm-white;
  border-radius: @gtm-radius-8;
}

// 表格空状态固定高 110（设计稿），内边距由 TABLE_EMPTY_OVERRIDES 置 0
.tableEmpty {
  height: 110px;
  padding: 0;
}
</style>
