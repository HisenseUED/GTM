<template>
  <gtm-sheet :show="show" :title="title" @update:show="emit('update:show', $event)">
    <!-- 价格明细表格 -->
    <gtm-state :loading="loading" :error="error" :error-text="GTM_TIPS.modalFailed" :empty="!list.length" @retry="load">
      <gtm-table :columns="COLUMNS" :rows="list" :row-key="getRowKey" :sticky-first="false">
        <template #statDate="{ row }">
          {{ row.statDate.replace(/-/g, '/') }}
        </template>
        <template #skuId="{ row }">
          {{ row.skuId || '--' }}
        </template>
        <template #finalPrice="{ row }">
          {{ formatPrice(row.finalPrice) }}
        </template>
        <template #originPrice="{ row }">
          {{ formatPrice(row.originPrice) }}
        </template>
        <template #fluctuation="{ row }">
          <span :class="getTrendClass(row.fluctuation)">{{ formatPercent(row.fluctuation) }}</span>
        </template>
      </gtm-table>
    </gtm-state>
    <!-- 分页：粒度为每个 SKU 每天一行 -->
    <gtm-pager :page="pageNum" :page-size="PAGE_SIZE" :total="total" @change="changePage" />
    <!-- 数据来源 -->
    <gtm-data-source :class="$style.source" card :info="dataSource" :period-label="periodLabel" />
  </gtm-sheet>
</template>

<script setup lang="ts">
/*
 * @Description: 竞品价格明细底部弹窗：该型号在时间周期内的每次调价（仅区间周期可用），表格 + 数据来源
 */
import { computed, ref, useCssModule, watch } from 'vue';
import { getCompetitorPriceDetailApi } from '@chatbi/shared/api/gtm';
import { GTM_TIPS, PRICE_DETAIL_PAGE_SIZES } from '@chatbi/shared/constants/gtm';
import { formatPercent, formatPrice, getPeriodLabel } from '@chatbi/shared/utils/gtm-format';
import type { ICompetitorPriceDetail, IDataSourceInfo, IPeriodValue } from '@chatbi/shared/types/gtm';
import GtmDataSource from './gtm-data-source.vue';
import GtmPager from './gtm-pager.vue';
import GtmSheet from './gtm-sheet.vue';
import GtmState from './gtm-state.vue';
import GtmTable from './gtm-table.vue';
import type { IMobileColumn } from './types';

interface Props {
  show: boolean; // 是否显示
  row: { brand: string; model: string; channel: string } | null; // 竞品记录（仅需品牌/型号/渠道定位明细）
  period: IPeriodValue; // 时间周期
  dataSource?: IDataSourceInfo | null; // 数据来源
}

const props = withDefaults(defineProps<Props>(), { dataSource: null });
const emit = defineEmits<{
  (e: 'update:show', value: boolean): void;
}>();

// 表格列（品牌 / 型号 / 渠道已在标题中）：日期 / SKU / 到手价 / 原价 / 日环比
const COLUMNS: IMobileColumn[] = [
  { key: 'statDate', title: '日期', width: 100 },
  { key: 'skuId', title: 'SKU', width: 150 },
  { key: 'finalPrice', title: '到手价', width: 100 },
  { key: 'originPrice', title: '原价', width: 100 },
  { key: 'fluctuation', title: '日环比', width: 100 },
];
// 每页条数（后端仅支持 15 / 30 / 50）
const PAGE_SIZE = PRICE_DETAIL_PAGE_SIZES[0];

const style = useCssModule();

// 明细（当前页）
const list = ref<ICompetitorPriceDetail[]>([]);
// 页码 / 总条数
const pageNum = ref(1);
const total = ref(0);
// 加载中
const loading = ref(false);
// 错误
const error = ref('');

// 统计周期
const periodLabel = computed(() => getPeriodLabel(props.period));
// 标题
const title = computed(() =>
  props.row ? `${props.row.brand} ${props.row.model} · ${props.row.channel} · 价格明细` : '价格明细',
);

// 打开时回到第一页
watch(
  () => props.show,
  (show) => {
    if (show) {
      pageNum.value = 1;
      total.value = 0;
      load();
    }
  },
);

/**
 * 翻页
 * @param {number} value 页码
 */
function changePage(value: number): void {
  pageNum.value = value;
  load();
}

/**
 * 行 key
 * @param {ICompetitorPriceDetail} row 行
 * @returns {string} key
 */
function getRowKey(row: ICompetitorPriceDetail): string {
  return row.id;
}

/**
 * 波动幅度颜色：上涨红色、下降蓝色、持平默认
 * @param {number | null} value 波动幅度
 * @returns {string} 样式类
 */
function getTrendClass(value: number | null): string {
  if (!value) {
    return '';
  }
  return value > 0 ? style.up : style.down;
}

/**
 * 加载明细
 * @returns {Promise<void>} 完成
 */
async function load(): Promise<void> {
  if (!props.row) {
    return;
  }
  list.value = [];
  error.value = '';
  loading.value = true;
  try {
    const page = await getCompetitorPriceDetailApi(props.row, props.period, pageNum.value, PAGE_SIZE);
    list.value = page.list;
    total.value = page.total;
  } catch (err) {
    error.value = GTM_TIPS.modalFailed;
  } finally {
    loading.value = false;
  }
}
</script>

<style module lang="less">
// 数据来源卡片与表格间距 12
.source {
  margin-top: 12px;
}

// 波动幅度：上涨红 / 下降蓝
.up {
  font-weight: 600;
  color: @gtm-danger;
}

.down {
  font-weight: 600;
  color: @gtm-link;
}
</style>
