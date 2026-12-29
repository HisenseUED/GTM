<template>
  <gtm-section
    title="重点产品销额·销量·均价"
    :desc="`TOP3核心型号经营指标 · 点击机型切换查看 · ${periodLabel}`"
    filled
  >
    <template #extra>
      <n-button text size="small" :class="$style.link" @click="emit('add')">
        <template #icon>
          <n-icon><add /></n-icon>
        </template>
        管理重点产品
      </n-button>
      <view-all-button @click="emit('jump')" />
    </template>
    <gtm-state
      :loading="loading"
      :error="error"
      :empty="!data?.length"
      empty-text="暂无重点产品，请点击右上角「管理重点产品」添加"
      @retry="emit('retry')"
    >
      <div v-if="current" :class="$style.body">
        <!-- 型号切换（胶囊 Tab） -->
        <div :class="$style.tabs" role="tablist">
          <button
            v-for="(item, index) in data"
            :key="item.model"
            type="button"
            role="tab"
            :aria-selected="index === activeIndex"
            :class="[$style.tab, index === activeIndex && $style.tabActive]"
            @click="activeIndex = index"
          >
            海信 {{ item.model }}
          </button>
        </div>

        <!-- 指标卡片：销量 / 销额 / 均价 -->
        <div :class="$style.cards">
          <article v-for="card in cards" :key="card.label" :class="$style.card">
            <span :class="$style.label">{{ card.label }}</span>
            <div :class="$style.valueRow">
              <span :class="$style.value">{{ card.value }}</span>
              <span v-if="card.unit" :class="$style.unit">{{ card.unit }}</span>
            </div>
            <span :class="[$style.delta, $style[getTrend(card.delta)]]">{{ formatPercent(card.delta) }}</span>
          </article>
        </div>

        <!-- 单日周期：不显示趋势图，仅汇总指标 -->
        <p v-if="!showTrend" :class="$style.hint">当前为单日周期，仅展示近两月汇总指标；切换为近7天、近30天或自定义周期可查看销量 / 均价走势。</p>
        <!-- 趋势图：销量（左轴）/ 均价（右轴），选了多日周期后才显示 -->
        <div v-else :class="$style.panel">
          <div :class="$style.chart">
            <gtm-echart :option="trendOption" aria-label="重点产品销量与均价趋势图" />
          </div>
        </div>
      </div>
    </gtm-state>
  </gtm-section>
</template>

<script setup lang="ts">
/*
 * @Description: 重点产品销额·销量·均价（Figma 89:39793）：型号胶囊 Tab + 三项指标卡 + 销量/均价双轴趋势图
 */
import { computed, ref, watch } from 'vue';
import type { EChartsOption } from 'echarts';
import type { CallbackDataParams } from 'echarts/types/dist/shared';
import { GTM_COLORS as C } from '@chatbi/shared/constants/gtm-tokens';
import { NButton, NIcon } from 'naive-ui';
import { Add } from '@vicons/carbon';
import { formatPercent, formatPrice } from '@chatbi/shared/utils/gtm-format';
import type { IKeyProduct } from '@chatbi/shared/types/gtm';
import GtmEchart from '@/components/gtm/gtm-echart.vue';
import GtmSection from '@/components/gtm/gtm-section.vue';
import GtmState from '@/components/gtm/gtm-state.vue';
import ViewAllButton from './view-all-button.vue';

interface Props {
  data: IKeyProduct[] | null; // 重点产品列表
  loading: boolean; // 加载中
  error: string; // 错误
  periodLabel: string; // 时间周期文案
  showTrend: boolean; // 是否显示趋势图（单日周期不显示）
}

interface IMetricCard {
  label: string; // 名称
  value: string; // 数值
  unit: string; // 单位
  delta: number | null; // 环比
}

// 销量折线色（图表主色1）
const SALES_COLOR = C.chart1;
// 均价折线色
const PRICE_COLOR = C.chartOrange;
// 辅助文本色
const AXIS_TEXT_COLOR = C.text2;

const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'jump'): void;
  (e: 'retry'): void;
  (e: 'add'): void;
}>();

// 当前选中的型号下标
const activeIndex = ref(0);

// 当前型号数据
const current = computed(() => props.data?.[activeIndex.value] ?? null);

// 指标卡片
const cards = computed<IMetricCard[]>(() => {
  const item = current.value;
  if (!item) {
    return [];
  }
  const prefix = props.showTrend ? '' : '近两月月均';
  return [
    { label: `${prefix}销量`, value: String(item.sales), unit: '台', delta: item.salesDelta },
    { label: `${prefix}销额`, value: `¥${item.amount.toFixed(1)}`, unit: '万', delta: item.amountDelta },
    { label: `${prefix}均价`, value: formatPrice(item.avgPrice), unit: '', delta: item.avgPriceDelta },
  ];
});

// 数据刷新后，选中下标越界则回到第一个
watch(
  () => props.data,
  (list) => {
    if (!list || activeIndex.value >= list.length) {
      activeIndex.value = 0;
    }
  },
);

// 趋势图：图例居中，销量（左轴实线）+ 均价（右轴虚线）
const trendOption = computed<EChartsOption>(() => {
  const trend = current.value?.trend || [];
  return {
    grid: { left: 40, right: 56, top: 40, bottom: 32 },
    legend: {
      top: 4,
      left: 'center',
      icon: 'roundRect',
      itemWidth: 12,
      itemHeight: 4,
      itemGap: 24,
      textStyle: { color: C.text1, fontSize: 12 },
    },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'line', lineStyle: { type: 'dashed', color: C.border3 } },
      formatter: (params: unknown) => {
        const list = params as CallbackDataParams[];
        const rows = list.map(
          (item) =>
            `${item.marker} ${item.seriesName}<b style="float:right;margin-left:24px">${Number(item.value).toLocaleString()}</b>`,
        );
        return `${list[0]?.name ?? ''}<br/>${rows.join('<br/>')}`;
      },
    },
    xAxis: {
      type: 'category',
      data: trend.map((item) => item.date),
      axisTick: { show: false },
      axisLine: { lineStyle: { color: C.border3 } },
      axisLabel: { color: AXIS_TEXT_COLOR },
    },
    yAxis: [
      {
        type: 'value',
        min: 0,
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: { lineStyle: { type: 'dashed', color: C.border2 } },
        axisLabel: { color: AXIS_TEXT_COLOR },
      },
      {
        type: 'value',
        min: 0,
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: { show: false },
        axisLabel: {
          color: AXIS_TEXT_COLOR,
          formatter: (value: number) => (value === 0 ? '0' : `¥${(value / 1000).toFixed(1)}k`),
        },
      },
    ],
    series: [
      {
        name: '销量',
        type: 'line',
        yAxisIndex: 0,
        showSymbol: false,
        lineStyle: { width: 2, color: SALES_COLOR },
        itemStyle: { color: SALES_COLOR },
        data: trend.map((item) => item.sales),
      },
      {
        name: '均价',
        type: 'line',
        yAxisIndex: 1,
        showSymbol: false,
        lineStyle: { width: 2, color: PRICE_COLOR, type: 'dashed' },
        itemStyle: { color: PRICE_COLOR },
        data: trend.map((item) => item.avgPrice),
      },
    ],
  };
});

/**
 * 环比方向
 * @param {number | null} value 环比（%）
 * @returns {'up' | 'down' | 'flat'} 上升 / 下降 / 持平
 */
function getTrend(value: number | null): 'up' | 'down' | 'flat' {
  if (!value) {
    return 'flat';
  }
  return value > 0 ? 'up' : 'down';
}
</script>

<style module lang="less">
.hint {
  // 与上方指标卡间距 8px（抵消 body 的 12px 间隙）；下方 16px 由卡片自身内边距提供
  margin: -4px 0 0;
  padding: 0;
  font-size: @gtm-font-12;
  line-height: 18px;
  color: @gtm-text-3;
}
.link {
  color: @gtm-primary;
}

.body {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

// 胶囊 Tab：灰底容器 + 选中白底加粗
.tabs {
  display: inline-flex;
  align-self: flex-start;
  gap: 2px;
  padding: 2px;
  // 容器底色 #E5E6EB（Figma）
  background: @gtm-fill-3;
  border-radius: @gtm-radius-4;
}

.tab {
  padding: 4px 12px;
  font-size: @gtm-font-14;
  line-height: 22px;
  color: @gtm-text-2;
  background: transparent;
  border: none;
  border-radius: @gtm-radius-4;
  cursor: pointer;

  &:hover {
    color: @gtm-text-1;
  }
}

.tabActive {
  font-weight: 600;
  color: @gtm-text-1;
  background: @gtm-white;
}

.cards {
  display: grid;
  // 销量 / 销额 / 均价始终一排三个
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.card {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px 16px;
  background: @gtm-white;
  border-radius: @gtm-radius-12;
}

.label {
  font-size: @gtm-font-14;
  color: @gtm-text-2;
}

.valueRow {
  display: flex;
  align-items: flex-end;
  gap: 4px;
}

.value {
  font-size: @gtm-font-24;
  font-weight: 600;
  line-height: 32px;
  color: @gtm-text-1;
}

.unit {
  padding-bottom: 4px;
  font-size: @gtm-font-14;
  color: @gtm-text-3;
}

// 环比：12px 加粗，上升红 / 下降蓝
.delta {
  font-size: @gtm-font-12;
  font-weight: 600;
}

.up {
  color: @gtm-danger;
}

.down {
  color: @gtm-link;
}

.flat {
  color: @gtm-text-3;
}

.panel {
  padding: 12px 16px;
  background: @gtm-white;
  border-radius: @gtm-radius-12;
}

.chart {
  height: 260px;
}
</style>
