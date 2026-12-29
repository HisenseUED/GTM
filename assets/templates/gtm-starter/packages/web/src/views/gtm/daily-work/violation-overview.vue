<template>
  <gtm-section title="价格违规概览" :desc="`违规走势与异常渠道占比 · ${periodLabel}`" filled>
    <template #extra>
      <view-all-button @click="emit('jump')" />
    </template>
    <gtm-state :loading="loading" :error="error" @retry="emit('retry')">
      <div :class="$style.grid">
        <!-- 违规趋势 -->
        <div :class="$style.panel">
          <span :class="$style.panelTitle">价格违规趋势</span>
          <gtm-empty v-if="!data?.trend.length" :class="$style.empty" />
          <div v-else :class="$style.chart">
            <gtm-echart :option="trendOption" aria-label="价格违规趋势折线图" />
          </div>
        </div>

        <!-- 异常渠道分布 -->
        <div :class="$style.panel">
          <span :class="$style.panelTitle">异常渠道分布</span>
          <gtm-empty v-if="!distribution.length" :class="$style.empty" />
          <div v-else :class="$style.chart">
            <gtm-echart :option="pieOption" aria-label="异常渠道分布饼图" />
          </div>
        </div>
      </div>
    </gtm-state>
  </gtm-section>
</template>

<script setup lang="ts">
/*
 * @Description: 价格违规概览：违规趋势折线图 + 异常渠道分布环图（单渠道无异常不纳入统计）
 */
import { computed } from 'vue';
import { GTM_COLORS as C } from '@chatbi/shared/constants/gtm-tokens';
import type { EChartsOption } from 'echarts';
import type { IViolationOverview } from '@chatbi/shared/types/gtm';
import GtmEchart from '@/components/gtm/gtm-echart.vue';
import GtmEmpty from '@/components/gtm/gtm-empty.vue';
import GtmSection from '@/components/gtm/gtm-section.vue';
import GtmState from '@/components/gtm/gtm-state.vue';
import ViewAllButton from './view-all-button.vue';

interface Props {
  data: IViolationOverview | null; // 违规概览
  loading: boolean; // 加载中
  error: string; // 错误
  periodLabel: string; // 时间周期文案
}

// 图表色板（设计稿 图表/主色1-4）
const CHART_COLORS = [C.chart1, C.chart2, C.chart3, C.chart4];

const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'jump'): void;
  (e: 'retry'): void;
}>();

// 有异常的渠道
const distribution = computed(() => (props.data?.distribution || []).filter((item) => item.count > 0));

// 折线图配置
const trendOption = computed<EChartsOption>(() => ({
  color: [CHART_COLORS[0]],
  grid: { left: 36, right: 16, top: 24, bottom: 28 },
  tooltip: {
    trigger: 'axis',
    // 当日数据未到货（value 为 null）提示「数据未到货」，0 为真实违规数量 0
    formatter: (params) => {
      const list = Array.isArray(params) ? params : [params];
      const point = list.length ? props.data?.trend[list[0].dataIndex] : undefined;
      if (!point) {
        return '';
      }
      return `${point.date}<br/>${point.value === null ? '数据未到货' : `违规数量：${point.value}`}`;
    },
  },
  xAxis: {
    type: 'category',
    data: props.data?.trend.map((item) => item.date) || [],
    axisLine: { lineStyle: { color: C.chartAxisLine } },
    axisLabel: { color: C.text3 },
  },
  yAxis: {
    type: 'value',
    minInterval: 1,
    splitLine: { lineStyle: { type: 'dashed', color: C.border2 } },
    axisLabel: { color: C.text3 },
  },
  series: [
    {
      name: '违规数量',
      type: 'line',
      smooth: true,
      symbolSize: 6,
      data: props.data?.trend.map((item) => item.value) || [],
      areaStyle: { color: 'rgba(34, 187, 179, 0.12)' },
    },
    // 辅助系列：仅在数据未到货的日期落一个不可见的点，使 tooltip 在这些日期也能触发
    {
      name: '数据未到货',
      type: 'line',
      silent: true,
      symbol: 'none',
      lineStyle: { opacity: 0 },
      data: props.data?.trend.map((item) => (item.value === null ? 0 : null)) || [],
    },
  ],
}));

// 异常 SKU 总数
const total = computed(() => distribution.value.reduce((sum, item) => sum + item.count, 0));

// 环图配置
const pieOption = computed<EChartsOption>(() => ({
  color: CHART_COLORS,
  tooltip: { trigger: 'item', formatter: '{b}：{c} 项（{d}%）' },
  // 图例置顶横排，环图在面板内左右居中（Figma）
  legend: { top: 0, left: 'center', icon: 'rect', itemWidth: 10, itemHeight: 10, textStyle: { color: C.text2 } },
  title: {
    text: String(total.value),
    subtext: '异常SKU',
    left: '50%',
    top: '44%',
    textAlign: 'center',
    textStyle: { fontSize: 20, fontWeight: 600, color: C.text1 },
    subtextStyle: { fontSize: 12, color: C.text3 },
  },
  series: [
    {
      type: 'pie',
      radius: ['48%', '70%'],
      center: ['50%', '56%'],
      label: { show: false },
      data: distribution.value.map((item) => ({ name: item.channel, value: item.count })),
    },
  ],
}));
</script>

<style module lang="less">
.grid {
  display: grid;
  // 列最小宽度置 0：否则 fr 列的最小宽度取内容宽度，图表画布撑住列宽，窗口缩小时列不收缩、图表溢出
  grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
  gap: 12px;

  // 宽度 < 1280：上下堆叠（Figma 页面断点）
  @media (max-width: 1279px) {
    grid-template-columns: minmax(0, 1fr);
  }
}

.panel {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 16px;
  background: @gtm-white;
  border-radius: @gtm-radius-12;
}

.panelTitle {
  font-size: @gtm-font-14;
  font-weight: 600;
  color: @gtm-text-1;
}

.chart {
  height: 240px;
}

.empty {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 240px;
}
</style>
