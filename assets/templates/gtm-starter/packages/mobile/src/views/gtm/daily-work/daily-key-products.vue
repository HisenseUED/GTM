<template>
  <gtm-section
    title="重点产品销额·销量·均价"
    :desc="`TOP3核心型号经营指标 · 点击机型切换查看 · ${periodLabel}`"
  >
    <!-- 查看全部 -->
    <template #extra>
      <span :class="$style.link" @click="emit('jump')">
        查看全部
        <van-icon name="arrow" size="12" />
      </span>
    </template>
    <!-- 添加重点产品型号 -->
    <gtm-add-model-button :class="$style.addBtn" @click="emit('add')" />
    <gtm-state
      :loading="loading"
      :error="error"
      :empty="!data?.length"
      @retry="emit('retry')"
    >
      <div v-if="current" :class="$style.body">
        <!-- 型号切换 -->
        <div :class="$style.chips">
          <button
            v-for="(item, index) in data"
            :key="item.model"
            type="button"
            :class="[$style.chip, index === activeIndex && $style.chipActive]"
            @click="activeIndex = index"
          >
            海信 {{ item.model }}
          </button>
        </div>
        <!-- 指标卡片：销量 / 销额 / 均价 -->
        <article v-for="card in cards" :key="card.label" :class="$style.card">
          <span :class="$style.label">{{ card.label }}</span>
          <div :class="$style.valueRow">
            <div :class="$style.valueWrap">
              <span :class="$style.value">{{ card.value }}</span>
              <span v-if="card.unit" :class="$style.unit">{{ card.unit }}</span>
            </div>
            <span :class="[$style.delta, $style[getTrend(card.delta)]]">{{ formatPercent(card.delta) }}</span>
          </div>
        </article>
        <!-- 单日周期：不显示趋势图，仅汇总指标 -->
        <p v-if="!showTrend" :class="$style.hint">当前为单日周期，仅展示近两月汇总指标；切换为近7天、近30天或自定义周期可查看销量 / 均价走势。</p>
        <!-- 趋势图：销量（左轴）/ 均价（右轴），选了多日周期后才显示 -->
        <div v-else :class="$style.card">
          <ul :class="$style.legend">
            <li :class="$style.legendItem"><i :class="[$style.legendDot, $style.legendSales]" />销量</li>
            <li :class="$style.legendItem"><i :class="[$style.legendDot, $style.legendPrice]" />均价</li>
          </ul>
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
 * @Description: 重点产品销额·销量·均价（Figma 132:42428）：型号切换 + 三项指标 + 销量/均价双轴趋势图
 */
import { GTM_COLORS as C } from '@chatbi/shared/constants/gtm-tokens';
import { computed, ref, watch } from 'vue';
import type { EChartsOption } from 'echarts';
import { formatPercent, formatPrice } from '@chatbi/shared/utils/gtm-format';
import type { IKeyProduct } from '@chatbi/shared/types/gtm';
import GtmEchart from '../../../components/gtm/gtm-echart.vue';
import GtmSection from '../../../components/gtm/gtm-section.vue';
import GtmState from '../../../components/gtm/gtm-state.vue';
import { useRemScale } from '../../../composables/use-rem-scale';

interface Props {
  data: IKeyProduct[] | null; // 重点产品列表
  loading: boolean; // 加载中
  error: string; // 错误
  periodLabel: string; // 周期文案
  showTrend: boolean; // 是否显示趋势图（单日周期不显示）
}

interface IMetricCard {
  label: string; // 名称
  value: string; // 数值
  unit: string; // 单位
  delta: number | null; // 环比
}

// 销量折线色（图表主色1）
const SALES_COLOR = C.primary5;
// 均价折线色
const PRICE_COLOR = C.chartOrange;
// 辅助文本色
const AXIS_TEXT_COLOR = C.text2;
// 网格虚线色
const GRID_LINE_COLOR = C.border2;
// 坐标轴线色
const AXIS_LINE_COLOR = C.border3;

const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'add'): void;
  (e: 'jump'): void;
  (e: 'retry'): void;
}>();

// 图表内字号、间距与页面 rem 缩放保持一致
const { px } = useRemScale();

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

// 趋势图：销量（左轴）+ 均价（右轴，虚线）
const trendOption = computed<EChartsOption>(() => {
  const trend = current.value?.trend || [];
  return {
    grid: { left: px(32), right: px(44), top: px(16), bottom: px(28) },
    tooltip: {
      trigger: 'axis',
      showContent: false,
      axisPointer: { type: 'line', lineStyle: { type: 'dashed', color: AXIS_LINE_COLOR } },
    },
    xAxis: {
      type: 'category',
      data: trend.map((item) => item.date),
      axisTick: { show: false },
      axisLine: { lineStyle: { color: AXIS_LINE_COLOR } },
      axisLabel: { color: AXIS_TEXT_COLOR, fontSize: px(12) },
    },
    yAxis: [
      {
        type: 'value',
        min: 0,
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: { lineStyle: { type: 'dashed', color: GRID_LINE_COLOR } },
        axisLabel: { color: AXIS_TEXT_COLOR, fontSize: px(12) },
      },
      {
        type: 'value',
        min: 0,
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: { show: false },
        axisLabel: {
          color: AXIS_TEXT_COLOR,
          fontSize: px(12),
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
        symbol: 'circle',
        lineStyle: { width: px(2), color: SALES_COLOR },
        itemStyle: { color: SALES_COLOR },
        data: trend.map((item) => item.sales),
        emphasis: {
          focus: 'none',
          scale: false,
          itemStyle: { color: C.white, borderColor: SALES_COLOR, borderWidth: px(2) },
          label: { show: true, position: 'right', fontSize: px(12), color: C.text1 },
        },
      },
      {
        name: '均价',
        type: 'line',
        yAxisIndex: 1,
        showSymbol: false,
        symbol: 'circle',
        lineStyle: { width: px(2), color: PRICE_COLOR, type: 'dashed' },
        itemStyle: { color: PRICE_COLOR },
        data: trend.map((item) => item.avgPrice),
        emphasis: {
          focus: 'none',
          scale: false,
          itemStyle: { color: C.white, borderColor: PRICE_COLOR, borderWidth: px(2) },
          label: { show: false },
        },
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
  margin: 0;
  font-size: @gtm-font-12;
  line-height: 18px;
  color: @gtm-text-3;
}
// 查看全部：12px 中粗 / #86909C，右侧带 12px 箭头
.link {
  display: inline-flex;
  align-items: center;
  font-size: @gtm-font-12;
  font-weight: 500;
  line-height: 18px;
  color: @gtm-text-3;
}


.addBtn {
  // 标题区自带 4px 下内边距，抵消后与上下间距均为 12
  margin-top: -4px;
}
.body {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

// 型号切换：横向排列，超出可滚动
.chips {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }
}

// 型号标签：高 28 / 圆角 4 / 14px
.chip {
  flex-shrink: 0;
  height: 28px;
  padding: 0 8px;
  font-size: @gtm-font-14;
  line-height: 20px;
  color: @gtm-text-1;
  white-space: nowrap;
  background: @gtm-fill-2;
  border: none;
  border-radius: @gtm-radius-4;
}

.chipActive {
  color: @gtm-primary-6;
  background: @gtm-primary-6-bg;
}

// 指标卡片：#F7F8FA / 圆角 12 / 内边距 12 16 / 间距 4
.card {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px 16px;
  background: @gtm-fill-1;
  border-radius: @gtm-radius-12;
}

// 名称：14px / 行高 22 / #4E5969
.label {
  font-size: @gtm-font-14;
  line-height: 22px;
  color: @gtm-text-2;
}

.valueRow {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 8px;
}

.valueWrap {
  display: flex;
  align-items: flex-end;
  gap: 4px;
}

// 数值：24px / 行高 34 / 加粗 / #1F2329
.value {
  font-size: 24px;
  font-weight: 600;
  line-height: 34px;
  color: @gtm-text-strong;
}

// 单位：14px / #86909C
.unit {
  font-size: @gtm-font-14;
  line-height: 24px;
  color: @gtm-text-3;
}

// 环比：14px 加粗，上升红 / 下降蓝
.delta {
  font-size: @gtm-font-14;
  font-weight: 600;
  line-height: 24px;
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

// 图例：水平居中
.legend {
  display: flex;
  justify-content: center;
  gap: 24px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.legendItem {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: @gtm-font-12;
  line-height: 18px;
  color: @gtm-text-1;
}

// 图例色块：12×4 圆角横条
.legendDot {
  display: block;
  width: 12px;
  height: 4px;
  border-radius: 2px;
}

.legendSales {
  background: @gtm-primary-5;
}

.legendPrice {
  background: @gtm-chart-orange;
}

// 趋势图高度
.chart {
  height: 240px;
}
</style>
