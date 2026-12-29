/*
 * @Description: 证据链「七日底价走势」折线图配置（PC / 移动端共用）
 */
import dayjs from 'dayjs';
import type { EChartsOption } from 'echarts';
import type { IEvidenceTrendPoint } from '../types/gtm';

// 折线主色（品牌青绿）
const LINE_COLOR = '#00AAA6';
// 坐标轴文字色
const AXIS_TEXT_COLOR = '#86909C';

/**
 * 趋势图是否有可画的数据（全部为 null 视为无数据）
 * @param {IEvidenceTrendPoint[] | undefined} points 趋势点
 * @returns {boolean} 是否有数据
 */
export function hasTrendData(points: IEvidenceTrendPoint[] | undefined): boolean {
  return !!points && points.some((item) => item.value !== null && item.value !== undefined);
}

/**
 * 格式化价格：¥1,868
 * @param {number} value 价格
 * @returns {string} 文案
 */
function formatYuan(value: number): string {
  return `¥${Math.round(value).toLocaleString('en-US')}`;
}

/**
 * 构建七日趋势折线配置：纵轴 3 个刻度，null 点断开不当 0 画，悬浮显示当日价格与口径
 * @param {IEvidenceTrendPoint[]} points 趋势点（按日期升序）
 * @param {string} seriesLabel 价格口径（如「月度底价」「到手价」）
 * @param {boolean} compact 是否紧凑（移动端缩小边距与字号）
 * @returns {EChartsOption} 图表配置
 */
export function buildEvidenceTrendOption(
  points: IEvidenceTrendPoint[],
  seriesLabel: string,
  compact = false,
): EChartsOption {
  const values = points.map((item) => item.value).filter((value): value is number => value !== null && value !== undefined);
  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  // 上下留白：价格持平时按价格 2% 留白，避免纵轴刻度重合
  const pad = Math.max((maxValue - minValue) * 0.2, maxValue * 0.02, 1);
  const min = Math.floor(minValue - pad);
  const max = Math.ceil(maxValue + pad);
  const fontSize = compact ? 11 : 12;
  return {
    grid: { left: compact ? 52 : 60, right: compact ? 16 : 24, top: 20, bottom: 28 },
    tooltip: {
      trigger: 'axis',
      confine: true,
      axisPointer: { type: 'line', lineStyle: { type: 'dashed', color: LINE_COLOR } },
      backgroundColor: '#1D2129',
      borderWidth: 0,
      textStyle: { color: '#fff', fontSize },
      formatter: (params: unknown) => {
        const item = (params as { dataIndex: number }[])[0];
        const point = points[item?.dataIndex ?? -1];
        if (!point || point.value === null || point.value === undefined) {
          return `${point?.date ?? ''}<br/>暂无数据`;
        }
        return `<b style="font-size:14px">${formatYuan(point.value)}</b><br/>${point.date} · ${seriesLabel}`;
      },
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: points.map((item) => dayjs(item.date).format('MM.DD')),
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#E5E6EB' } },
      axisLabel: { color: AXIS_TEXT_COLOR, fontSize },
    },
    yAxis: {
      type: 'value',
      min,
      max,
      interval: (max - min) / 2,
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: { lineStyle: { color: '#F2F3F5' } },
      axisLabel: { color: AXIS_TEXT_COLOR, fontSize, formatter: (value: number) => formatYuan(value) },
    },
    series: [
      {
        name: seriesLabel,
        type: 'line',
        data: points.map((item) => item.value),
        connectNulls: false,
        symbol: 'circle',
        symbolSize: 7,
        lineStyle: { width: 2, color: LINE_COLOR },
        itemStyle: { color: '#fff', borderColor: LINE_COLOR, borderWidth: 2 },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(0,170,166,0.20)' },
              { offset: 1, color: 'rgba(0,170,166,0)' },
            ],
          },
        },
      },
    ],
  };
}
