<template>
  <gtm-section title="重点产品明细" :desc="`点击表头可排序 · 共 ${modelCount} 款重点产品`" marked>
    <template #extra>
      <n-button @click="handleExport">
        <template #icon>
          <icon-download :size="14" />
        </template>
        导出
      </n-button>
    </template>
    <gtm-state :loading="loading" :error="error" @retry="emit('retry')">
      <n-data-table
        :columns="columns"
        :data="list"
        :row-key="(row: IKeyModelRow) => row.id"
        :scroll-x="scrollX"
        :single-line="true"
        :theme-overrides="TABLE_EMPTY_OVERRIDES"
        size="small"
      >
        <template #empty>
          <gtm-empty :class="$style.tableEmpty" />
        </template>
      </n-data-table>
    </gtm-state>
  </gtm-section>
</template>
<script setup lang="ts">
/*
 * @Description: 重点产品明细（V1.1）：周模式展示月 + 周，月模式仅展示月；环比 / 变化值红升蓝降（与我品价格巡检一致）；
 *   行业排名按销额；点击表头升降序排序；右上角导出 CSV。列宽遵循数据表格列宽规范（数值列右对齐、等宽数字、不省略）
 */
import { computed, h } from 'vue';
import { NButton, NDataTable, useMessage } from 'naive-ui';
import type { DataTableColumns } from 'naive-ui';
import { GTM_COLORS as C } from '@chatbi/shared/constants/gtm-tokens';
import { IconDownload } from '@arco-design/web-vue/es/icon';
import dayjs from 'dayjs';
import { EXPORT_EMPTY_TIP } from '@chatbi/shared/constants/gtm';
import { checkExportRows, downloadCsvRows } from '@chatbi/shared/utils/gtm-data/export';
import { buildKeyModelDetailTable } from '@chatbi/shared/utils/gtm-data/key-model-detail';
import { formatNumber, formatPrice } from '@chatbi/shared/utils/gtm-format';
import type { IKeyModelRow, KeyModelPeriodMode } from '@chatbi/shared/types/gtm-pages';
import GtmEmpty from '@/components/gtm/gtm-empty.vue';
import GtmSorterIcon from '@/components/gtm/gtm-sorter-icon.vue';
import GtmTrendValue from '@/components/gtm/gtm-trend-value.vue';
import GtmSection from '@/components/gtm/gtm-section.vue';
import GtmState from '@/components/gtm/gtm-state.vue';
import { TABLE_EMPTY_OVERRIDES } from '@/hooks/use-gtm-theme';
interface Props {
  list: IKeyModelRow[]; // 明细
  modelCount: number; // 已选重点产品数
  periodMode: KeyModelPeriodMode; // 周期粒度
  loading: boolean; // 加载中
  error: string; // 错误
}
const props = defineProps<Props>();
const emit = defineEmits<{ (e: 'retry'): void }>();
const message = useMessage();
/**
 * 表头排序图标
 * @param {{ order: 'ascend' | 'descend' | false }} param0 排序状态
 * @returns {VNode} 图标
 */
function renderSorterIcon({ order }: { order: 'ascend' | 'descend' | false }): ReturnType<typeof h> {
  return h(GtmSorterIcon, { order });
}
// 列宽：文本列 / 数值列
const TEXT_W = 100;
const NUM_W = 110;
/**
 * 环比 / 变化值渲染：红升蓝降（与我品价格巡检一致），0 不着色
 * @param {number} value 值
 * @param {string} unit 单位后缀
 * @returns {VNode} 节点
 */
function renderChange(value: number, unit: string): ReturnType<typeof h> {
  const sign = value > 0 ? '+' : '';
  return h(GtmTrendValue, { value, text: `${sign}${value}${unit}`, bold: true });
}
/**
 * 构造数值列（右对齐、可排序）
 * @param {string} title 列名
 * @param {keyof IKeyModelRow} key 字段
 * @param {(row: IKeyModelRow) => ReturnType<typeof h> | string} render 渲染
 * @returns {DataTableColumns<IKeyModelRow>[number]} 列
 */
function numColumn(
  title: string,
  key: keyof IKeyModelRow,
  render: (row: IKeyModelRow) => ReturnType<typeof h> | string,
): DataTableColumns<IKeyModelRow>[number] {
  return {
    title,
    key,
    width: NUM_W,
    align: 'right',
    sorter: (a: IKeyModelRow, b: IKeyModelRow) => Number(a[key]) - Number(b[key]),
    render,
  };
}
const columns = computed<DataTableColumns<IKeyModelRow>>(() => buildColumns().map(withSorterIcon));
/**
 * 为可排序列挂上统一的排序图标
 * @param {DataTableColumns<IKeyModelRow>[number]} col 列
 * @returns {DataTableColumns<IKeyModelRow>[number]} 列
 */
function withSorterIcon(col: DataTableColumns<IKeyModelRow>[number]): DataTableColumns<IKeyModelRow>[number] {
  return 'sorter' in col && col.sorter ? { ...col, renderSorterIcon } : col;
}
/**
 * 构建列
 * @returns {DataTableColumns<IKeyModelRow>} 列
 */
function buildColumns(): DataTableColumns<IKeyModelRow> {
  const period: DataTableColumns<IKeyModelRow> = [
    { title: '月', key: 'month', width: TEXT_W, sorter: 'default' },
  ];
  if (props.periodMode === 'week') {
    period.push({ title: '周', key: 'week', width: 130, sorter: 'default' });
  }
  return [
    ...period,
    { title: '品牌', key: 'brand', width: TEXT_W, sorter: 'default' },
    { title: '型号', key: 'model', width: 130, sorter: 'default', render: (row) => h('b', row.model) },
    { title: '渠道', key: 'channel', width: TEXT_W, sorter: 'default' },
    { title: '核心分类', key: 'coreType', width: TEXT_W, sorter: 'default' },
    numColumn('销量', 'units', (row) => h('span', [h('b', formatNumber(row.units)), ' 台'])),
    numColumn('销量环比', 'unitsMoM', (row) => renderChange(row.unitsMoM, '%')),
    numColumn('销额', 'amount', (row) => h('span', [h('b', `¥${row.amount.toFixed(1)}`), ' 万'])),
    numColumn('销额环比', 'amountMoM', (row) => renderChange(row.amountMoM, '%')),
    numColumn('成交均价', 'avgPrice', (row) => formatPrice(row.avgPrice)),
    numColumn('均价环比', 'avgPriceMoM', (row) => renderChange(row.avgPriceMoM, '%')),
    numColumn('市场份额', 'share', (row) => `${row.share}%`),
    numColumn('份额变化', 'shareChange', (row) => renderChange(row.shareChange, 'pct')),
    numColumn('行业排名', 'rank', (row) => h('span', ['第 ', h('b', row.rank), ' 名'])),
    numColumn('排名变化', 'rankChange', (row) => {
      if (row.rankChange === 0) {
        return h('span', { style: { color: C.text3 } }, '—');
      }
      // 排名上升红、下降蓝（红升蓝降）
      const up = row.rankChange > 0;
      return h(GtmTrendValue, { value: row.rankChange, text: `${up ? '↑' : '↓'}${Math.abs(row.rankChange)}`, bold: true });
    }),
  ];
}
// 横向滚动宽度：各列宽度之和
const scrollX = computed(() => columns.value.reduce((sum, col) => sum + Number((col as { width?: number }).width || 0), 0));
/**
 * 导出当前明细 CSV
 */
function handleExport(): void {
  if (!props.list.length) {
    message.warning(EXPORT_EMPTY_TIP);
    return;
  }
  const { headers, rows } = buildKeyModelDetailTable(props.list, props.periodMode);
  const tip = checkExportRows(rows.length);
  if (tip) {
    message.warning(tip);
    return;
  }
  downloadCsvRows(`重点产品表现-明细-${dayjs().format('YYYYMMDD')}.csv`, headers, rows);
  message.success('已导出重点产品表现明细');
}
</script>
<style module lang="less">
// 表格空状态固定高 110，内边距由 TABLE_EMPTY_OVERRIDES 置 0
.tableEmpty {
  height: 110px;
  padding: 0;
}
</style>
