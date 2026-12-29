<template>
  <!-- 弹窗最高 600px，超出时表格内部滚动（分页与数据来源始终可见） -->
  <gtm-modal :show="show" :title="title" size="lg" :max-height="MODAL_MAX_HEIGHT" @update:show="emit('update:show', $event)">
    <!-- 口径说明：日环比计算方式与首行基准日 -->
    <div :class="$style.desc">
      展示该品牌、型号、渠道的所有SKU在所选时间段的每日价格数据，日环比 =（当日到手价 - 前一日到手价）/ 前一日到手价。首行基准日：{{ baseDate }}
    </div>
    <gtm-state :loading="loading" :error="error" :error-text="GTM_TIPS.modalFailed" :empty="!list.length" @retry="load">
      <n-data-table
        :columns="columns"
        :data="list"
        :row-key="(row: ICompetitorPriceDetail) => row.id"
        :max-height="TABLE_MAX_HEIGHT"
        size="small"
      />
    </gtm-state>
    <!-- 分页：粒度为每个 SKU 每天一行，30 天 × 多 SKU 会超过一页 -->
    <div v-if="total" :class="$style.pager">
      <n-pagination
        :page="pageNum"
        :page-size="pageSize"
        :item-count="total"
        :page-sizes="PRICE_DETAIL_PAGE_SIZES"
        show-size-picker
        @update:page="changePage"
        @update:page-size="changePageSize"
      >
        <template #prefix>共 {{ total }} 条</template>
      </n-pagination>
    </div>
    <gtm-data-source :info="dataSource" :class="$style.source" />
  </gtm-modal>
</template>

<script setup lang="ts">
/*
 * @Description: 竞品价格明细弹窗：该品牌、型号、渠道下所有 SKU 在所选时间段的每日价格（仅区间周期可用，≤30 天）
 *   按后端返回顺序渲染（日期正序 + 同日 SKU 升序），分页 15 / 30 / 50
 */
import { computed, h, ref, useCssModule, watch } from 'vue';
import { NDataTable, NPagination } from 'naive-ui';
import type { DataTableColumns } from 'naive-ui';
import { getCompetitorPriceDetailApi, getDataSourceApi, getPriceDetailBaseDate } from '@chatbi/shared/api/gtm';
import { GTM_TIPS, PRICE_DETAIL_PAGE_SIZES, SHOW_DATA_SOURCE } from '@chatbi/shared/constants/gtm';
import { formatPercent, formatPrice } from '@chatbi/shared/utils/gtm-format';
import type { ICompetitorPriceDetail, IDataSourceInfo, IPeriodValue } from '@chatbi/shared/types/gtm';
import GtmDataSource from './gtm-data-source.vue';
import GtmModal from './gtm-modal.vue';
import GtmState from './gtm-state.vue';

interface Props {
  show: boolean; // 是否显示
  row: { brand: string; model: string; channel: string } | null; // 竞品记录（仅需品牌/型号/渠道定位明细）
  period: IPeriodValue; // 时间周期
}

const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'update:show', value: boolean): void;
}>();

// 弹窗最大高度
const MODAL_MAX_HEIGHT = 600;
// 表格内容区最大高度：600 - 标题栏 49 - 内边距 48 - 说明 30 - 表头 39 - 分页 44 - 数据来源及间距 76
const TABLE_MAX_HEIGHT = 314;

const style = useCssModule();
// 明细列表（当前页）
const list = ref<ICompetitorPriceDetail[]>([]);
// 总条数
const total = ref(0);
// 页码 / 每页条数（后端仅支持 15 / 30 / 50）
const pageNum = ref(1);
const pageSize = ref(PRICE_DETAIL_PAGE_SIZES[0]);
// 数据来源
const dataSource = ref<IDataSourceInfo | null>(null);
// 加载中
const loading = ref(false);
// 错误
const error = ref('');
// 请求序号：翻页过快时丢弃过期响应
let requestSeq = 0;

// 弹窗标题：品牌 型号 · 渠道 · 价格明细
const title = computed(() =>
  props.row ? `${props.row.brand} ${props.row.model} · ${props.row.channel} · 价格明细` : '价格明细',
);
// 首行基准日（起始日期前一天）
const baseDate = computed(() => getPriceDetailBaseDate(props.period).replace(/-/g, '/'));
// 表格列：日期 / 品牌 / 型号 / 渠道 / SKU / 到手价 / 原价 / 日环比（null 一律 --）
const columns: DataTableColumns<ICompetitorPriceDetail> = [
  { title: '日期', key: 'statDate', width: 110, render: (row) => row.statDate.replace(/-/g, '/') },
  { title: '品牌', key: 'brand', width: 80, ellipsis: { tooltip: true } },
  { title: '型号', key: 'model', minWidth: 140, ellipsis: { tooltip: true } },
  { title: '渠道', key: 'channel', width: 80, ellipsis: { tooltip: true } },
  { title: 'SKU', key: 'skuId', minWidth: 160, ellipsis: { tooltip: true }, render: (row) => row.skuId || '--' },
  { title: '到手价', key: 'finalPrice', width: 100, render: (row) => formatPrice(row.finalPrice) },
  { title: '原价', key: 'originPrice', width: 100, render: (row) => formatPrice(row.originPrice) },
  {
    title: '日环比',
    key: 'fluctuation',
    width: 100,
    render: (row) => h('span', { class: getTrendClass(row.fluctuation) }, formatPercent(row.fluctuation)),
  },
];

// 打开弹窗：回到第一页并加载
watch(
  () => props.show,
  (show) => {
    if (show) {
      pageNum.value = 1;
      total.value = 0;
      loadDataSource();
      load();
    }
  },
);

/**
 * 日环比颜色：上涨红色、下降蓝色、持平默认
 * @param {number | null} value 日环比
 * @returns {string} 样式类
 */
function getTrendClass(value: number | null): string {
  if (!value) {
    return '';
  }
  return value > 0 ? style.up : style.down;
}

/**
 * 加载数据来源（与明细分页解耦，翻页不重复请求）
 * @returns {Promise<void>} 完成
 */
async function loadDataSource(): Promise<void> {
  dataSource.value = null;
  if (!SHOW_DATA_SOURCE) {
    return;
  }
  try {
    dataSource.value = await getDataSourceApi('competitorDetail');
  } catch (err) {
    // 数据来源失败不影响明细展示
    dataSource.value = null;
  }
}

/**
 * 加载当前页价格明细
 * @returns {Promise<void>} 完成
 */
async function load(): Promise<void> {
  if (!props.row) {
    return;
  }
  const seq = ++requestSeq;
  list.value = [];
  error.value = '';
  loading.value = true;
  try {
    const page = await getCompetitorPriceDetailApi(props.row, props.period, pageNum.value, pageSize.value);
    if (seq !== requestSeq) {
      return;
    }
    list.value = page.list;
    total.value = page.total;
  } catch (err) {
    if (seq === requestSeq) {
      error.value = GTM_TIPS.modalFailed;
    }
  } finally {
    if (seq === requestSeq) {
      loading.value = false;
    }
  }
}

/**
 * 翻页
 * @param {number} value 页码
 */
function changePage(value: number): void {
  pageNum.value = value;
  load();
}

/**
 * 切换每页条数：回到第一页
 * @param {number} value 每页条数
 */
function changePageSize(value: number): void {
  pageSize.value = value;
  pageNum.value = 1;
  load();
}
</script>

<style module lang="less">
// 日环比：上涨红 / 下降蓝
.up {
  font-weight: 600;
  color: @gtm-danger;
}

.down {
  font-weight: 600;
  color: @gtm-link;
}

// 口径说明：12px 次要文字，与表格间距 12
.desc {
  margin-bottom: 12px;
  font-size: @gtm-font-12;
  line-height: 18px;
  color: @gtm-text-2;
}

// 分页：居右，与表格间距 12
.pager {
  display: flex;
  justify-content: flex-end;
  margin-top: 12px;
}

.source {
  margin-top: 16px;
}
</style>
