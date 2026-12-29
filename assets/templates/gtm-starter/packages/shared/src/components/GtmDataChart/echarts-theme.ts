/*
 * @Description: ECharts 主题（同步自 Hilnsight theme/echarts-pangea）：Pangea 调色盘 + 数值轴千分位 / K·M·B 缩写
 */
import * as echarts from 'echarts';
import { abbreviateNumber, thousands } from '../../utils/gtm-data/format-metric';
export const PANGEA_THEME_NAME = 'gtm-pangea';
// Pangea 调色盘
export const PANGEA_PALETTE = ['#22BBB3', '#40A6EE', '#FFA870', '#FF5959', '#47C8C5', '#71D8F6', '#719BF6', '#F5C541'];
// primary 色阶，用于漏斗 / 占比单色渐变
export const PANGEA_PRIMARY_SCALE = ['#00AAA6', '#22BBB3', '#4ACCC1', '#79DDD1', '#ADEEE4'];
// 深色块上的反白文字色
export const CHART_LABEL_ON_FILL = '#FFFFFF';
const TEXT_1 = '#1D2129';
const TEXT_2 = '#4E5969';
const BORDER_2 = '#E5E6EB';
const FILL_2 = '#F2F3F5';
let registered = false;
/**
 * 注册主题（仅一次）
 */
export function registerPangeaTheme(): void {
  if (registered) {
    return;
  }
  echarts.registerTheme(PANGEA_THEME_NAME, {
    color: PANGEA_PALETTE,
    textStyle: { fontFamily: "'PingFang SC', 'Nunito Sans', sans-serif", color: TEXT_2 },
    title: { textStyle: { color: TEXT_1, fontWeight: 600, fontSize: 14 } },
    categoryAxis: {
      axisLine: { lineStyle: { color: BORDER_2 } },
      axisTick: { show: false },
      axisLabel: { color: TEXT_2, fontSize: 12 },
      splitLine: { show: false },
    },
    valueAxis: {
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        color: TEXT_2,
        fontSize: 12,
        // 数值轴刻度：千分位 / 大数缩写
        formatter: (v: number) => (Math.abs(v) >= 1000 ? abbreviateNumber(v) : thousands(v)),
      },
      splitLine: { lineStyle: { color: FILL_2, type: 'dashed' } },
      nameTextStyle: { color: TEXT_2, fontSize: 12 },
    },
    legend: { textStyle: { color: TEXT_2, fontSize: 12 } },
    tooltip: {
      backgroundColor: '#FFFFFF',
      borderColor: BORDER_2,
      borderWidth: 1,
      textStyle: { color: TEXT_1, fontSize: 13 },
      extraCssText: 'box-shadow: 0 4px 10px rgba(0,0,0,0.1);',
    },
  });
  registered = true;
}
