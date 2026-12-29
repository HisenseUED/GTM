<template>
  <gtm-section title="我品价格巡检明细" marked>
    <!-- 统计标签（Figma）：严重 / 紧急 / 一般 / 待处理，居右 -->
    <template #extra>
      <span :class="$style.stat">
        <gtm-level-tag level="serious" :count="data?.stat.serious ?? 0" />
        <gtm-level-tag level="urgent" :count="data?.stat.urgent ?? 0" />
        <gtm-level-tag level="normal" :count="data?.stat.normal ?? 0" />
        <span :class="$style.pendingTag">待处理 {{ data?.stat.pending ?? 0 }}</span>
      </span>
      <!-- V1.0 小版本：导出明细（所选筛选范围内全部明细，修改前 / 修改后两个 sheet） -->
      <n-button :loading="exporting" :disabled="!data?.total" @click="emit('export')">
        <template #icon>
          <icon-download :size="14" />
        </template>
        导出
      </n-button>
    </template>
    <!-- 无数据时保留表头，表格内显示空状态（与每日重点工作「我品价格预警」一致） -->
    <gtm-state :loading="loading" :error="error" @retry="emit('retry')">
      <n-data-table
        :columns="columns"
        :data="data?.list || []"
        :row-key="(row: IInspectionRow) => row.id"
        :row-class-name="getRowClass"
        :scroll-x="scrollX"
        :single-line="false"
        :theme-overrides="TABLE_EMPTY_OVERRIDES"
        size="small"
      >
        <!-- 表格空状态（Figma 117:72591：高 110 / 图标与文案间距 4） -->
        <template #empty>
          <gtm-empty :class="$style.tableEmpty" />
        </template>
      </n-data-table>
    </gtm-state>
    <div v-if="data?.total" :class="$style.pager">
      <n-pagination
        :page="pageNum"
        :page-size="pageSize"
        :item-count="data.total"
        :page-sizes="PAGE_SIZES"
        show-size-picker
        show-quick-jumper
        @update:page="emit('page', $event)"
        @update:page-size="emit('page-size', $event)"
      >
        <template #prefix>共 {{ data.total }} 条</template>
      </n-pagination>
    </div>
  </gtm-section>
</template>

<script setup lang="ts">
/*
 * @Description: 我品价格巡检明细：按型号、渠道合并分组，异常行红色高亮，操作按处理状态展示
 */
import { computed, h } from 'vue';
import { NButton, NDataTable, NPagination } from 'naive-ui';
import { IconDownload } from '@arco-design/web-vue/es/icon';
import type { DataTableColumns } from 'naive-ui';
import { PAGE_SIZES } from '@chatbi/shared/constants/gtm';
import { formatNumber, formatPercent, formatPrice } from '@chatbi/shared/utils/gtm-format';
import type { IInspectionPage, IInspectionRow } from '@chatbi/shared/types/gtm';
import { GTM_TIPS } from '@chatbi/shared/constants/gtm';
import GtmLevelTag from '@/components/gtm/gtm-level-tag.vue';
import GtmProcessTag from '@/components/gtm/gtm-process-tag.vue';
import GtmRowActions from '@/components/gtm/gtm-row-actions.vue';
import GtmSection from '@/components/gtm/gtm-section.vue';
import GtmEmpty from '@/components/gtm/gtm-empty.vue';
import GtmState from '@/components/gtm/gtm-state.vue';
import GtmTrendValue from '@/components/gtm/gtm-trend-value.vue';
import { TABLE_EMPTY_OVERRIDES } from '@/hooks/use-gtm-theme';

interface Props {
  data: IInspectionPage | null; // 分页数据
  loading: boolean; // 加载中
  error: string; // 错误
  pageNum: number; // 页码
  pageSize: number; // 每页条数
  exporting?: boolean; // 导出中
}

const props = withDefaults(defineProps<Props>(), { exporting: false });
const emit = defineEmits<{
  (e: 'retry'): void;
  (e: 'page', value: number): void;
  (e: 'page-size', value: number): void;
  (e: 'detail', row: IInspectionRow): void;
  (e: 'process', row: IInspectionRow): void;
  (e: 'ignore', row: IInspectionRow): void;
  (e: 'export'): void;
}>();


// 合并单元格跨度：每行在型号/渠道分组中的 rowSpan（非分组首行为 0）
const spans = computed(() => {
  const list = props.data?.list || [];
  const sameModel = (a: IInspectionRow, b: IInspectionRow) => a.model === b.model;
  const sameChannel = (a: IInspectionRow, b: IInspectionRow) => a.model === b.model && a.channel === b.channel;
  return {
    model: list.map((_, index) => getRunLength(list, index, sameModel)),
    channel: list.map((_, index) => getRunLength(list, index, sameChannel)),
  };
});

// 当页是否有带颜色的行（冰箱品类）
const hasColor = computed(() => (props.data?.list || []).some((row) => !!row.color));
// 横向滚动宽度：基础列 1580，含颜色列再加 140
const scrollX = computed(() => (hasColor.value ? 1720 : 1580));

// 表格列
const columns = computed<DataTableColumns<IInspectionRow>>(() => [
  {
    title: '型号',
    key: 'model',
    width: 110,
    fixed: 'left',
    ellipsis: { tooltip: true },
    rowSpan: (_, index) => spans.value.model[index] || 1,
  },
  {
    title: '渠道',
    key: 'channel',
    width: 80,
    fixed: 'left',
    ellipsis: { tooltip: true },
    rowSpan: (_, index) => spans.value.channel[index] || 1,
  },
  { title: '店铺名称', key: 'shopName', minWidth: 180, ellipsis: { tooltip: true } },
  // V1.0 小版本：颜色列（冰箱品类有值；当页没有任何带颜色的行时整列隐藏），位于店铺名称之后
  ...(hasColor.value
    ? [
        {
          title: '颜色',
          key: 'color',
          width: 140,
          ellipsis: { tooltip: true },
          render: (row: IInspectionRow) => row.color || '--',
        },
      ]
    : []),
  {
    title: '页面价格',
    key: 'pagePrice',
    width: 100,
    ellipsis: { tooltip: true },
    render: (row) => formatPrice(row.pagePrice),
  },
  {
    title: '到手价',
    key: 'finalPrice',
    width: 100,
    ellipsis: { tooltip: true },
    render: (row) => formatPrice(row.finalPrice),
  },
  // V1.0 小版本：「月度底价」列隐藏（价差仍按月度底价计算，底价在导出明细与证据链趋势中查看）
  {
    title: '价差/价差率',
    key: 'priceDiff',
    width: 150,
    render: (row) =>
      row.priceDiff === null || row.basePrice === null
        ? '--'
        : // 价差与价差率分别着色（Figma）：正数红、负数蓝、0 默认色；分隔符跟随价差颜色
          h('span', [
            h(GtmTrendValue, { value: row.priceDiff, text: `${formatPrice(row.priceDiff)}/` }),
            h(GtmTrendValue, { value: row.priceDiffRate, text: formatPercent(row.priceDiffRate) }),
          ]),
  },
  {
    title: '预警等级',
    key: 'level',
    width: 100,
    render: (row) => row.basePrice === null
        ? h(GtmLevelTag, { level: 'ok', emptyText: GTM_TIPS.noBasePrice })
        : h(GtmLevelTag, { level: row.level, emptyText: '--' }),
  },
  {
    title: '处理状态',
    key: 'status',
    width: 100,
    render: (row) => h(GtmProcessTag, { status: row.level === 'ok' ? null : row.status }),
  },
  {
    title: '销量',
    key: 'salesVolume',
    width: 90,
    ellipsis: { tooltip: true },
    render: (row) => (row.salesVolume === null ? '--' : `${formatNumber(row.salesVolume)}台`),
  },
  {
    title: '销额',
    key: 'salesAmount',
    width: 110,
    ellipsis: { tooltip: true },
    render: (row) => (row.salesAmount === null ? '--' : `¥${formatNumber(row.salesAmount / 10000)}万`),
  },
  {
    title: '操作',
    key: 'actions',
    width: 150,
    fixed: 'right',
    render: (row) =>
      h(GtmRowActions, {
        status: row.level === 'ok' ? null : row.status,
        onDetail: () => emit('detail', row),
        onProcess: () => emit('process', row),
        onIgnore: () => emit('ignore', row),
      }),
  },
]);

/**
 * 计算分组首行的连续行数，非首行返回 0
 * @param {IInspectionRow[]} list 列表
 * @param {number} index 当前行
 * @param {(a: IInspectionRow, b: IInspectionRow) => boolean} isSame 分组判定
 * @returns {number} rowSpan
 */
function getRunLength(
  list: IInspectionRow[],
  index: number,
  isSame: (a: IInspectionRow, b: IInspectionRow) => boolean,
): number {
  if (index > 0 && isSame(list[index - 1], list[index])) {
    return 0;
  }
  let length = 1;
  while (index + length < list.length && isSame(list[index], list[index + length])) {
    length++;
  }
  return length;
}

/**
 * 行样式（V1.1 不做整行高亮）
 * @returns {string} 行样式类
 */
function getRowClass(): string {
  // 设计稿 V1.1 明细行不做整行底色高亮
  return '';
}
</script>

<style module lang="less">
// 表格空状态固定高 110（设计稿），内边距由 TABLE_EMPTY_OVERRIDES 置 0
.tableEmpty {
  height: 110px;
  padding: 0;
}

// 导出按钮图标：14×14
.btnIcon {
  display: block;
  width: 14px;
  height: 14px;
}

// 统计标签组：标签间距 8
.stat {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-right: 12px;
}

// 待处理：灰色标签（Figma tag 中号：内边距 2 8 / 12px 行高 20 / 圆角 4）
.pendingTag {
  padding: 2px 8px;
  font-size: @gtm-font-12;
  line-height: 20px;
  white-space: nowrap;
  color: @gtm-text-1;
  background: @gtm-fill-2;
  border-radius: @gtm-radius-4;
}

// 使用不透明色，避免固定列在横向滚动时透出底层内容
.abnormalRow td {
  background: @gtm-danger-bg-light !important;
}

.pager {
  display: flex;
  justify-content: flex-end;
}
</style>
