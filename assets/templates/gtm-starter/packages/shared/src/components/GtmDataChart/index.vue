<template>
  <div ref="elRef" :class="$style.chart" role="img" :aria-label="data.title" />
</template>
<script setup lang="ts">
/*
 * @Description: 对话内图表（同步自 Hilnsight ChartView，PC / 移动端共用）：柱 / 条 / 折线 / 面积 / 饼 / 漏斗 / 组合（双轴）。
 *   坐标轴标题「指标名（单位）」；数值轴千分位 + K/M/B 缩写；组合图左轴绝对值、右轴相对值；暴露 getDataURL 供导出 PNG
 */
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import * as echarts from 'echarts';
import type { EChartsOption } from 'echarts';
import { abbreviateNumber, axisTitle, axisValueLabel, formatCurrency } from '../../utils/gtm-data/format-metric';
import type { DataViewType, IDataColumn, IDataResult } from '../../types/gtm-data';
import { CHART_LABEL_ON_FILL, PANGEA_PALETTE, PANGEA_PRIMARY_SCALE, PANGEA_THEME_NAME, registerPangeaTheme } from './echarts-theme';
interface Props {
  data: IDataResult; // 数据结果（已按搜索 / 筛选 / 排序处理）
  view: DataViewType; // 当前视图类型（非 table）
}
const props = defineProps<Props>();
const elRef = ref<HTMLElement | null>(null);
const chart = shallowRef<echarts.ECharts | null>(null);
let resizeObserver: ResizeObserver | null = null;
// 分类超过 100 时合并为「其他」（PRD 5.1.4.3）
const MAX_CATEGORIES = 100;
// 维度列与指标列
const dimCol = computed<IDataColumn | undefined>(() => props.data.columns.find((c) => c.role === 'dim'));
const metricCols = computed<IDataColumn[]>(() => props.data.columns.filter((c) => c.role === 'metric'));
const symbol = computed(() => props.data.currencySymbol ?? '¥');
// 参与绘制的行：超过 100 条时前 99 条 + 其他
const mergedInfo = computed(() => {
  const rows = props.data.rows;
  if (rows.length <= MAX_CATEGORIES) {
    return { rows, mergedCount: 0 };
  }
  const head = rows.slice(0, MAX_CATEGORIES - 1);
  const tail = rows.slice(MAX_CATEGORIES - 1);
  const other: Record<string, string | number> = {};
  props.data.columns.forEach((c) => {
    const total = tail.reduce((sum, r) => sum + Number(r[c.key] ?? 0), 0);
    other[c.key] = c.role === 'dim' ? '其他' : c.agg === 'avg' ? Math.round((total / tail.length) * 10) / 10 : total;
  });
  return { rows: [...head, other], mergedCount: tail.length };
});
/**
 * 分类标签
 * @returns {string[]} 标签
 */
function getCategories(): string[] {
  const d = dimCol.value;
  return mergedInfo.value.rows.map((r, i) => (d ? String(r[d.key] ?? '') : String(i + 1)));
}
/**
 * 指标数值序列
 * @param {IDataColumn} col 指标列
 * @returns {number[]} 数值
 */
function seriesData(col: IDataColumn | undefined): number[] {
  return col ? mergedInfo.value.rows.map((r) => Number(r[col.key] ?? 0)) : [];
}
/**
 * 指标值格式化（货币加符号，否则缩写；百分比列加 %）
 * @param {IDataColumn | undefined} col 列
 * @param {number} v 值
 * @returns {string} 文本
 */
function fmtMetric(col: IDataColumn | undefined, v: number): string {
  if (col?.unit === '%') {
    return `${v}%`;
  }
  return col?.currency ? formatCurrency(v, symbol.value) : abbreviateNumber(v);
}
const valueAxis = (col: IDataColumn | undefined, extra: Record<string, unknown> = {}) => ({
  type: 'value' as const,
  name: axisTitle(col?.label ?? '', col?.unit),
  axisLabel: { formatter: (v: number) => axisValueLabel(v) },
  ...extra,
});
/**
 * 带图例图表的上边距：窄屏（< 480）图例会换行，需要留出更多空间
 * @returns {number} 上边距
 */
function legendTop(): number {
  const narrow = (elRef.value?.clientWidth ?? 600) < 480;
  return narrow ? 84 : 48;
}
/**
 * 构造图表配置
 * @returns {EChartsOption} 配置
 */
function buildOption(): EChartsOption {
  const metrics = metricCols.value;
  const cats = getCategories();
  const tooltipExtra = mergedInfo.value.mergedCount
    ? (name: string) => (name === '其他' ? `（合并 ${mergedInfo.value.mergedCount} 项）` : '')
    : () => '';
  const axisTooltip = {
    trigger: 'axis' as const,
    axisPointer: { type: 'shadow' as const },
    valueFormatter: (v: unknown) => abbreviateNumber(Number(v)),
  };
  const legend = (list: string[]) => ({ data: list, top: 0, left: 0, right: 0, type: 'plain' as const });
  switch (props.view) {
    case 'bar':
      return {
        tooltip: axisTooltip,
        legend: metrics.length > 1 ? legend(metrics.map((m) => m.label)) : undefined,
        grid: { left: 64, right: 24, top: metrics.length > 1 ? legendTop() : 32, bottom: 28 },
        xAxis: { type: 'category', data: cats },
        yAxis: valueAxis(metrics[0]),
        series: metrics.map((m) => ({
          name: m.label,
          type: 'bar' as const,
          barMaxWidth: 36,
          itemStyle: { borderRadius: [4, 4, 0, 0] },
          data: seriesData(m),
        })),
      };
    case 'hbar':
      return {
        tooltip: axisTooltip,
        grid: { left: 24, right: 48, top: 24, bottom: 24, containLabel: true },
        xAxis: valueAxis(metrics[0]),
        yAxis: { type: 'category', data: [...cats].reverse() },
        series: [
          {
            name: metrics[0]?.label,
            type: 'bar' as const,
            barMaxWidth: 20,
            itemStyle: { borderRadius: [0, 4, 4, 0] },
            data: [...seriesData(metrics[0])].reverse(),
          },
        ],
      };
    case 'line':
    case 'area': {
      const area = props.view === 'area';
      return {
        tooltip: { trigger: 'axis', valueFormatter: (v: unknown) => abbreviateNumber(Number(v)) },
        legend: legend(metrics.map((m) => m.label)),
        grid: { left: 64, right: 24, top: legendTop(), bottom: 28 },
        xAxis: { type: 'category', boundaryGap: false, data: cats },
        yAxis: valueAxis(metrics[0]),
        series: metrics.map((m) => ({
          name: m.label,
          type: 'line' as const,
          smooth: true,
          showSymbol: !area && cats.length <= 14,
          areaStyle: area ? { opacity: 0.18 } : undefined,
          data: seriesData(m),
        })),
      };
    }
    case 'pie':
      return {
        tooltip: {
          trigger: 'item',
          formatter: (p: unknown) => {
            const item = p as { name: string; value: number; percent: number };
            return `${item.name}: ${fmtMetric(metrics[0], item.value)} (${item.percent}%)${tooltipExtra(item.name)}`;
          },
        },
        legend: { bottom: 0 },
        series: [
          {
            type: 'pie' as const,
            radius: ['45%', '70%'],
            center: ['50%', '45%'],
            data: cats.map((name, i) => ({
              name,
              value: seriesData(metrics[0])[i],
              itemStyle: { color: PANGEA_PRIMARY_SCALE[i % PANGEA_PRIMARY_SCALE.length] },
            })),
            label: { color: 'inherit' },
          },
        ],
      };
    case 'funnel':
      return {
        tooltip: {
          trigger: 'item',
          formatter: (p: unknown) => {
            const item = p as { name: string; value: number };
            return `${item.name}: ${abbreviateNumber(item.value)}`;
          },
        },
        series: [
          {
            type: 'funnel' as const,
            left: 24,
            right: 24,
            top: 16,
            bottom: 16,
            minSize: '20%',
            sort: 'descending',
            data: cats.map((name, i) => ({
              name,
              value: seriesData(metrics[0])[i],
              itemStyle: { color: PANGEA_PRIMARY_SCALE[i % PANGEA_PRIMARY_SCALE.length] },
            })),
            label: { color: CHART_LABEL_ON_FILL, position: 'inside' },
          },
        ],
      };
    case 'combo': {
      // 左轴（主轴）绝对值类、右轴（次轴）相对值 / 单位值类
      const leftMetrics = metrics.filter((m) => m.axis !== 'right');
      const rightMetrics = metrics.filter((m) => m.axis === 'right');
      return {
        tooltip: axisTooltip,
        legend: legend(metrics.map((m) => m.label)),
        grid: { left: 64, right: 64, top: legendTop(), bottom: 28 },
        xAxis: { type: 'category', data: cats },
        yAxis: [valueAxis(leftMetrics[0]), valueAxis(rightMetrics[0], { splitLine: { show: false } })],
        series: metrics.map((m) => {
          const right = m.axis === 'right';
          return {
            name: m.label,
            // 绝对值走柱、相对值走线
            type: (right ? 'line' : 'bar') as 'line' | 'bar',
            yAxisIndex: right ? 1 : 0,
            smooth: right,
            barMaxWidth: 28,
            itemStyle: right ? undefined : { borderRadius: [4, 4, 0, 0] },
            data: seriesData(m),
          };
        }),
      };
    }
    default:
      return {};
  }
}
/**
 * 渲染 / 刷新图表
 */
function render(): void {
  if (!chart.value) {
    return;
  }
  chart.value.setOption(buildOption(), true);
}
onMounted(() => {
  registerPangeaTheme();
  if (!elRef.value) {
    return;
  }
  chart.value = echarts.init(elRef.value, PANGEA_THEME_NAME);
  render();
  resizeObserver = new ResizeObserver(() => chart.value?.resize());
  resizeObserver.observe(elRef.value);
});
onBeforeUnmount(() => {
  resizeObserver?.disconnect();
  chart.value?.dispose();
  chart.value = null;
});
watch(() => [props.view, props.data], render, { deep: true });
// 色板引用一次，避免未使用告警（分组柱 / 组合图沿用主题色）
void PANGEA_PALETTE;
/**
 * 导出 PNG 的 dataURL
 * @returns {string} dataURL
 */
function getDataURL(): string {
  return chart.value?.getDataURL({ type: 'png', pixelRatio: 2, backgroundColor: '#fff' }) || '';
}
defineExpose({ getDataURL });
</script>
<style module lang="less">
.chart {
  width: 100%;
  height: 320px;
}
</style>
