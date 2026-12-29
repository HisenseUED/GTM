<template>
  <gtm-section title="价格违规概览" :desc="`违规走势与异常渠道占比 · ${periodLabel}`">
    <!-- 查看全部 -->
    <template #extra>
      <span :class="$style.link" @click="emit('jump')">
        查看全部
        <van-icon name="arrow" size="12" />
      </span>
    </template>
    <gtm-state :loading="loading" :error="error" @retry="emit('retry')">
      <div :class="$style.cards">
        <!-- 价格违规趋势 -->
        <div :class="$style.card">
          <span :class="$style.cardTitle">价格违规趋势</span>
          <div v-if="data?.trend.length" :class="$style.lineChart">
            <gtm-echart :option="trendOption" aria-label="价格违规趋势折线图" />
          </div>
          <gtm-empty v-else compact />
        </div>
        <!-- 异常渠道分布 -->
        <div :class="$style.card">
          <span :class="$style.cardTitle">异常渠道分布</span>
          <!-- 图例：独立于图表，宽度不足时自动换行且不挤占图表区域 -->
          <ul v-if="distribution.length" :class="$style.legend">
            <li v-for="(item, index) in distribution" :key="item.channel" :class="$style.legendItem">
              <i :class="$style.legendDot" :style="{ background: CHART_COLORS[index % CHART_COLORS.length] }" />
              {{ item.channel }}
            </li>
          </ul>
          <div v-if="distribution.length" :class="$style.pieChart">
            <gtm-echart :option="pieOption" aria-label="异常渠道分布环图" />
            <!-- 环图中心文案：用 HTML 叠加，保证与圆心严格居中且随页面缩放 -->
            <div :class="$style.pieCenter">
              <span :class="$style.pieCenterLabel">异常SKU</span>
              <span :class="$style.pieCenterValue">{{ total }}</span>
            </div>
          </div>
          <gtm-empty v-else compact />
        </div>
      </div>
    </gtm-state>
  </gtm-section>
</template>

<script setup lang="ts">
/*
 * @Description: 价格违规概览（Figma 129:41824，移动端纵向排列）：违规趋势折线图 + 异常渠道分布环图
 */
import { GTM_COLORS as C } from '@chatbi/shared/constants/gtm-tokens';
import { computed } from 'vue';
import type { EChartsOption } from 'echarts';
import type { CallbackDataParams } from 'echarts/types/dist/shared';
import type { IViolationOverview } from '@chatbi/shared/types/gtm';
import GtmEchart from '../../../components/gtm/gtm-echart.vue';
import GtmEmpty from '../../../components/gtm/gtm-empty.vue';
import GtmSection from '../../../components/gtm/gtm-section.vue';
import GtmState from '../../../components/gtm/gtm-state.vue';
import { useRemScale } from '../../../composables/use-rem-scale';

interface Props {
  data: IViolationOverview | null; // 违规概览
  loading: boolean; // 加载中
  error: string; // 错误
  periodLabel: string; // 周期文案
}

// 图表色板（设计稿 图表/主色1-4）
const CHART_COLORS = [C.primary5, C.chart2, C.chart3, C.chart4];
// 辅助文本色
const AXIS_TEXT_COLOR = C.text2;
// 网格虚线色
const GRID_LINE_COLOR = C.border2;
// 坐标轴线色
const AXIS_LINE_COLOR = C.border3;

const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'jump'): void;
  (e: 'retry'): void;
}>();

// 图表内字号、间距与页面 rem 缩放保持一致
const { px } = useRemScale();

// 有异常的渠道（无异常渠道不纳入统计）
const distribution = computed(() => (props.data?.distribution || []).filter((item) => item.count > 0));
// 异常总数
const total = computed(() => distribution.value.reduce((sum, item) => sum + item.count, 0));

// 折线图：无面积填充，点击/触摸时显示竖向虚线与选中点
const trendOption = computed<EChartsOption>(() => ({
  color: [CHART_COLORS[0]],
  grid: { left: px(28), right: px(16), top: px(16), bottom: px(28) },
  tooltip: {
    trigger: 'axis',
    showContent: false,
    axisPointer: { type: 'line', lineStyle: { type: 'dashed', color: AXIS_LINE_COLOR } },
  },
  xAxis: {
    type: 'category',
    data: props.data?.trend.map((item) => item.date) || [],
    axisTick: { show: false },
    axisLine: { lineStyle: { color: AXIS_LINE_COLOR } },
    axisLabel: { color: AXIS_TEXT_COLOR, fontSize: px(12) },
  },
  yAxis: {
    type: 'value',
    minInterval: 1,
    axisLine: { show: false },
    axisTick: { show: false },
    splitLine: { lineStyle: { type: 'dashed', color: GRID_LINE_COLOR } },
    axisLabel: { color: AXIS_TEXT_COLOR, fontSize: px(12) },
  },
  series: [
    {
      type: 'line',
      smooth: true,
      showSymbol: false,
      symbol: 'circle',
      lineStyle: { width: px(2) },
      data: props.data?.trend.map((item) => item.value) || [],
      emphasis: {
        focus: 'none',
        scale: false,
        itemStyle: { color: C.white, borderColor: CHART_COLORS[0], borderWidth: px(2) },
        label: { show: true, position: 'right', fontSize: px(12), color: C.text1 },
      },
    },
  ],
}));

// 环图：图例在上，外侧两行标签（渠道+项数 / 占比），中心为异常 SKU 总数
const pieOption = computed<EChartsOption>(() => ({
  color: CHART_COLORS,
  tooltip: { show: false },
  series: [
    {
      type: 'pie',
      // 环形收小，给左右两侧的外部标签留出空间
      radius: ['38%', '52%'],
      center: ['50%', '50%'],
      startAngle: 90,
      clockwise: true,
      itemStyle: { borderColor: C.fill1, borderWidth: px(2) },
      labelLine: { length: px(8), length2: px(8), lineStyle: { color: AXIS_LINE_COLOR } },
      label: {
        // 标签贴容器左右边缘对齐，且不截断文字
        alignTo: 'edge',
        edgeDistance: 0,
        overflow: 'none',
        formatter: (params: CallbackDataParams) =>
          `{name|${params.name}}{count|${params.value}项}\n{pct|占比${Math.round(params.percent ?? 0)}%}`,
        lineHeight: px(20),
        rich: {
          name: { fontSize: px(12), color: AXIS_TEXT_COLOR },
          count: { fontSize: px(12), fontWeight: 600 },
          pct: { fontSize: px(12), color: AXIS_TEXT_COLOR },
        },
      },
      data: distribution.value.map((item, index) => ({
        name: item.channel,
        value: item.count,
        label: { rich: { count: { color: CHART_COLORS[index % CHART_COLORS.length] } } },
      })),
    },
  ],
}));
</script>

<style module lang="less">
// 查看全部：12px 中粗 / #86909C，右侧带 12px 箭头
.link {
  display: inline-flex;
  align-items: center;
  font-size: @gtm-font-12;
  font-weight: 500;
  line-height: 18px;
  color: @gtm-text-3;
}

// 图表卡片列表：间距 12
.cards {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

// 图表卡片：#F7F8FA / 圆角 12 / 内边距 12 16 / 间距 8
.card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 16px;
  background: @gtm-fill-1;
  border-radius: @gtm-radius-12;
}

// 卡片标题：14px / 行高 20 / 中粗 / #1D2129
.cardTitle {
  font-size: @gtm-font-14;
  font-weight: 500;
  line-height: 20px;
  color: @gtm-text-1;
}

// 折线图高度 256
.lineChart {
  height: 256px;
}

// 图例：水平居中，宽度不足时换行（横向间距 24 / 纵向间距 8）
.legend {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px 24px;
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

// 图例色块：12×12 圆角方块
.legendDot {
  display: block;
  width: 12px;
  height: 12px;
  border-radius: 2px;
}

// 环图高度（含外侧标签），作为中心文案的定位容器
.pieChart {
  position: relative;
  height: 260px;
}

// 环图中心文案：绝对定位在圆心（圆心为容器 50% / 50%），不拦截触摸
.pieCenter {
  position: absolute;
  top: 50%;
  left: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  transform: translate(-50%, -50%);
  pointer-events: none;
}

// 标签：14px / 行高 20 / #4E5969
.pieCenterLabel {
  font-size: @gtm-font-14;
  line-height: 20px;
  color: @gtm-text-2;
}

// 总数：28px / 行高 34 / 加粗 / #1D2129
.pieCenterValue {
  font-size: 28px;
  font-weight: 600;
  line-height: 34px;
  color: @gtm-text-1;
}
</style>
