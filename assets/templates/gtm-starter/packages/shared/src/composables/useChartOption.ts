/**
 * 图表配置公共逻辑
 * 抽取自 ChartNew.vue (PC) 和 MobileChart.vue (移动端) 的共享图表配置
 */
import { formatNum, formatNumber } from '@chatbi/shared/utils/dataResolve/dataUtil';
import {
  getChartData,
  getSelected,
  getYAxisIndex,
  getZoomEnd,
  Field,
  getPieData,
  PC_DEFAULT_VISIBLE_CATEGORY_COUNT,
} from '@chatbi/shared/utils/dataResolve/chartUtil';
import { isValidDate } from '@chatbi/shared/utils/functions/index';
import { chartColors as colors } from '@chatbi/shared/constants/enum';
import type { ECharts } from 'echarts';

// ========================
// 类型定义
// ========================

/** 图表系列项（对应 dataUtil 中的 BaseSeries） */
export interface ChartSeriesItem {
  name: string;
  suffix: string;
}

/** 平台差异化配置 */
export interface PlatformConfig {
  /** 平台标识：pc / mobile */
  platform: 'pc' | 'mobile';
  /** 柱状图/折线图 barWidth（支持像素值或百分比字符串） */
  barWidth: number | string;
  /** 横向柱状图 barWidth（支持像素值或百分比字符串） */
  hbarBarWidth: number | string;
  /** grid.top */
  gridTop: string;
  /** h-bar grid.right */
  gridRightHBar: string;
  /** bar/line grid.right */
  gridRightBarLine: string;
  /** 是否启用 tooltip */
  tooltipEnabled: boolean;
  /** 图例模式: echarts 内置 / 隐藏(DOM 外置) */
  legendMode: 'echarts' | 'hidden';
  /** 饼图中心位置 */
  pieCenter: [string, string];
  /** h-bar 数值标签是否显示 */
  hbarLabelShow: boolean;
  /** h-bar xAxis splitNumber（移动端传 3，PC 不传） */
  hbarXAxisSplitNumber?: number;
  /** h-bar 双轴第二轴 position（移动端传 'top'，PC 不传） */
  hbarSecondAxisPosition?: string;
  /** h-bar 双轴第二轴是否隐藏 splitLine */
  hbarSecondAxisSplitLineHidden?: boolean;
  /** h-bar 双轴第二轴 nameTextStyle */
  hbarSecondAxisNameTextStyle: {
    align: string;
    verticalAlign?: string;
    padding?: number[];
  };
  /** bar/line 双轴第二轴 nameTextStyle（不传则使用与第一轴相同的 nameTextStyle） */
  barLineSecondAxisNameTextStyle?: {
    align: string;
    padding?: number[];
  };
}

// ========================
// 平台配置常量
// ========================

export const PC_PLATFORM_CONFIG: PlatformConfig = {
  platform: 'pc',
  barWidth: '50%',
  hbarBarWidth: '50%',
  gridTop: '70px',
  gridRightHBar: '10%',
  gridRightBarLine: '3%',
  tooltipEnabled: true,
  legendMode: 'echarts',
  pieCenter: ['30%', '50%'],
  hbarLabelShow: true,
  hbarSecondAxisNameTextStyle: {
    align: 'right',
    verticalAlign: 'top',
    padding: [-18, 0, 0, 10],
  },
};

export const MOBILE_PLATFORM_CONFIG: PlatformConfig = {
  platform: 'mobile',
  barWidth: 7,
  hbarBarWidth: 7,
  gridTop: '35px',
  gridRightHBar: '40px',
  gridRightBarLine: '8%',
  tooltipEnabled: false,
  legendMode: 'hidden',
  pieCenter: ['50%', '50%'],
  hbarLabelShow: false,
  hbarXAxisSplitNumber: 3,
  hbarSecondAxisPosition: 'top',
  hbarSecondAxisSplitLineHidden: true,
  hbarSecondAxisNameTextStyle: {
    align: 'left',
    verticalAlign: 'top',
    padding: [-18, 0, 0, 10],
  },
  barLineSecondAxisNameTextStyle: {
    align: 'right',
    padding: [0, 0, 0, 10],
  },
};

// ========================
// 日期轴标签格式化
// ========================

/** h-bar 纵轴日期格式化：年份在前 "2025 01-01" */
export function formatDateAxisLabelHBar(value: string, index: number, yearSet: string[]): string {
  if (isValidDate(value)) {
    const parts = value.split('-');
    const year = parts[0] || '';
    const month = parts[1] || '';
    const day = parts[2] || '';
    yearSet[index] = year;
    if (index === 0 || year !== yearSet[index - 1]) {
      return `${year} ${month}${day ? '-' : ''}${day}`;
    }
    return `${month}${day ? '-' : ''}${day}`;
  }
  return value;
}

/** bar/line 横轴日期格式化：月份在前换行显示 "01-01\n2025" */
export function formatDateAxisLabelBarLine(value: string, index: number, yearSet: string[]): string {
  if (isValidDate(value)) {
    const parts = value.split('-');
    const year = parts[0] || '';
    const month = parts[1] || '';
    const day = parts[2] || '';
    yearSet[index] = year;
    if (index === 0 || year !== yearSet[index - 1]) {
      return `${month}${day ? '-' : ''}${day}\n${year}`;
    }
    return `${month}${day ? '-' : ''}${day}`;
  }
  return value;
}


// ========================
// 基础配置生成器
// ========================

export function getBaseTextStyle() {
  return { fontSize: 14, color: ' #4B5563' };
}

/** h-bar 数值标签可见阈值：可见柱子总数超过此值时隐藏标签，防止重叠 */
export const HBAR_LABEL_VISIBLE_THRESHOLD = 30;

/**
 * 计算 PC 端 bar/h-bar 默认状态下的 barMaxWidth 百分比
 * 目标：无论数据量多少，默认展示的柱子宽度统一为“30 天可见”时的宽度
 * - N >= 30: dataZoom 窗口已限制为 30 天，band = plot/30，直接用 '50%'
 * - N < 30: 满窗显示，band = plot/N，需缩小 barMaxWidth 使柱宽 = plot/60
 */
export function getPCDefaultBarMaxWidth(dataCount: number): string {
  if (dataCount <= 0 || dataCount >= PC_DEFAULT_VISIBLE_CATEGORY_COUNT) {
    return '50%';
  }
  // 柱宽 = bandWidth × barMaxWidth% = (plot/N) × (N/60×100)% = plot/60（与 30 天时一致）
  const percent = (dataCount / PC_DEFAULT_VISIBLE_CATEGORY_COUNT) * 50;
  return `${percent}%`;
}

/** 根据 dataZoom 范围计算 h-bar 当前可见的柱子总数（类别数 × 系列数） */
export function getHBarVisibleCount(
  dataset: (string | number)[][],
  zoomRange: { start?: number; end?: number; startValue?: number; endValue?: number },
  seriesCount = 1,
): number {
  if (!dataset?.length) return 0;
  const dataCount = dataset.length - 1;
  if (dataCount <= 0 || seriesCount <= 0) return 0;
  let visibleCount = 0;
  // 索引模式（移动端）：endValue - startValue + 1 为窗口内类别数，兼容 startValue 非零场景
  if (zoomRange.endValue !== undefined) {
    const startIdx = zoomRange.startValue ?? 0;
    visibleCount = Math.max(1, Math.min(zoomRange.endValue - startIdx + 1, dataCount));
  } else {
    // 百分比模式（PC）
    const end = zoomRange.end ?? 100;
    const start = zoomRange.start ?? 0;
    const visibleRatio = (end - start) / 100;
    visibleCount = Math.max(1, Math.ceil(visibleRatio * dataCount));
  }
  return Math.max(1, visibleCount * seriesCount);
}

/** inside 类型 dataZoom 配置项 */
export interface DataZoomInsideConfig {
  type: 'inside';
  xAxisIndex?: number;
  yAxisIndex?: number;
  start?: number;
  end?: number;
  startValue?: number;
  endValue?: number;
  zoomOnMouseWheel: boolean;
  moveOnMouseMove: boolean;
  zoomLock: boolean;
  preventDefaultMouseMove: boolean;
}

export function getDataZoomConfig(
  chartType: string,
  dataset: (string | number)[][],
  platform?: 'pc' | 'mobile',
): DataZoomInsideConfig[] {
  const zoomRange = getZoomEnd(chartType, dataset, platform);

  // h-bar 使用 yAxis（类别轴在纵向）
  if (chartType === 'h-bar') {
    return [
      {
        type: 'inside',
        yAxisIndex: 0,
        ...zoomRange,
        // 移动端禁用滚轮缩放（zoomOnMouseWheel）并锁定缩放窗口（zoomLock），仅保留触摸平移
        zoomOnMouseWheel: platform !== 'mobile',
        moveOnMouseMove: true,
        zoomLock: platform === 'mobile',
        preventDefaultMouseMove: false,
      },
    ];
  }

  // bar/line 使用 xAxis（类别轴在横向）
  return [
    {
      type: 'inside',
      xAxisIndex: 0,
      ...zoomRange,
      // 移动端禁用滚轮缩放（zoomOnMouseWheel），inside dataZoom 仍保留触摸捏合缩放
      zoomOnMouseWheel: platform !== 'mobile',
      moveOnMouseMove: true,
      zoomLock: platform === 'mobile',
      preventDefaultMouseMove: false,
    },
  ];
}

export function getBaseLabel() {
  return {
    show: true,
    position: 'top',
    color: '#000000',
    fontSize: 12,
    fontWeight: 500,
  };
}

export function getBaseYAxis() {
  const baseTextStyle = getBaseTextStyle();
  return {
    type: 'value' as const,
    nameLocation: 'end',
    axisLabel: {
      formatter: (value: number) => formatNum(value),
      ...baseTextStyle,
    },
    splitLine: {
      lineStyle: {
        type: 'dashed' as const,
        color: '#999DA2',
        width: 1,
      },
    },
  };
}

// ========================
// Tooltip 配置
// ========================

/** 轴类图表（bar/line/h-bar）tooltip */
export function getBaseTooltipOption(type: number, seriesMeasures: ChartSeriesItem[]) {
  return {
    trigger: 'axis' as const,
    borderWidth: 0,
    formatter: (params: commonChartParam[]) => {
      const els: string[] = [];
      params.forEach((param: commonChartParam) => {
        const value = (type === 1 ? param.value[1] : param.value[0]) || '--';
        const suffix = seriesMeasures[param.componentIndex]?.suffix || '';
        els.push(` <div>${param.marker}${param.seriesName}: ${value}${suffix}</div>`);
      });
      return `<strong>${params[0].name}</strong><br/>${els.join('')}`;
    },
    textStyle: {
      fontSize: 14,
      color: '#3D3D3D',
    },
  };
}

/** 饼图 tooltip */
export function getPieTooltipOption(pieUnit: string, dataset: (string | number)[][]) {
  const baseTextStyle = getBaseTextStyle();
  return {
    trigger: 'item' as const,
    confine: true,
    position: (
      _point: number[],
      _params: unknown,
      dom: HTMLElement,
      rect: { width: number; height: number },
      size: { contentSize: number[]; viewSize: number[] },
    ) => {
      // 水平居中，垂直跟随鼠标但留出边距
      const tooltipWidth = size.contentSize[0];
      const tooltipHeight = size.contentSize[1];
      const chartWidth = size.viewSize[0];
      const chartHeight = size.viewSize[1];
      const margin = 10;
      // 水平居中
      let x = (chartWidth - tooltipWidth) / 2;
      // 垂直位置：尽量跟随鼠标，但不超出边界
      let y = _point[1] - tooltipHeight / 2;
      y = Math.max(margin, Math.min(y, chartHeight - tooltipHeight - margin));
      return [x, y];
    },
    formatter: (params: commonChartParam & { percent?: number }) => {
      const shortName = params.name.split(' ')[0];
      const color = params.color;
      let value = params.value[1];
      let suffix = pieUnit;
      if (suffix && !['%', '点', '百分点'].includes(suffix)) {
        const [a, b] = formatNumber(params.value[params.componentIndex + 1] as unknown as number, suffix);
        value = a as number;
        suffix = b;
      }
      return `
            <span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${color};margin-right:5px;"></span>
            <span><strong>${shortName}</strong>
            <div >${dataset[0][1]}: ${value}${suffix} | 占比: ${params.percent ?? ''}%
            </div>
          `;
    },
    textStyle: baseTextStyle,
    extraCssText: `
      min-height: 70px;
      max-width: 280px;
      border-radius: 8px;
      opacity: 1;
      background: #FFFFFF;
      box-shadow: 0px 4px 10px 0px rgba(0, 0, 0, 0.16);
      border: none;
      word-break: break-all;
      white-space: normal;
    `,
  };
}

// ========================
// ECharts 内置图例配置
// ========================

export function getEchartsLegendOption(
  dataset: (string | number)[][],
  orient: 'horizontal' | 'vertical' = 'horizontal',
  overrides?: Record<string, unknown>,
) {
  const baseTextStyle = getBaseTextStyle();
  return {
    type: 'scroll' as const,
    orient,
    top: orient === 'horizontal' ? '10px' : '20',
    right: orient === 'horizontal' ? '1%' : '20%',
    icon: 'circle' as const,
    itemGap: 20,
    itemWidth: 9,
    itemHeight: 9,
    pageIconSize: 12,
    textStyle: { ...baseTextStyle },
    formatter: (name: string) => name,
    pageTextStyle: { color: '#333' },
    pageButtonItemGap: 5,
    pageButtonGap: 10,
    pageFormatter: '{current}/{total}',
    height: 'auto',
    maxHeight: 60,
    selected: getSelected(dataset[0]),
    ...overrides,
  };
}

// ========================
// 数据预处理
// ========================

export interface ChartPreprocessResult {
  measures: Field[];
  uniq_units: string[];
  pieUnit: string;
  dataset: (string | number)[][];
  seriesMeasures: ChartSeriesItem[];
}

export function preprocessChartData(
  formattedFields: Field[],
  formatNumRows: (string | number)[][],
  chartType: string,
): ChartPreprocessResult {
  const measures = formattedFields.filter((item: Field) => item.role === 'measure');
  const units: string[] = measures.map((item: Field) => item.format?.formattedSuffix || '');
  const uniq_units: string[] = [...new Set(units)];
  const pieUnit = measures.find((item: Field) => item.alias?.includes('实际值'))?.format?.formattedSuffix ?? '';
  const [dataset, seriesMeasures] = getChartData(formattedFields, formatNumRows, chartType);

  return { measures, uniq_units, pieUnit, dataset, seriesMeasures };
}

// ========================
// 核心 Option 生成
// ========================

export function generateChartOption(
  chartType: string,
  dataset: (string | number)[][],
  seriesMeasures: ChartSeriesItem[],
  measures: Field[],
  uniq_units: string[],
  pieUnit: string,
  config: PlatformConfig,
): Record<string, unknown> {
  const borderRadius = 13;
  const baseTextStyle = getBaseTextStyle();
  const dataZoom = getDataZoomConfig(chartType, dataset, config.platform);
  const baseLabel = getBaseLabel();
  const baseYAxis = getBaseYAxis();

  // PC 端 bar/h-bar 默认柱宽统一为 30 天基准，移动端保持固定像素值
  const dataCount = dataset.length - 1;
  const isPCBarType = config.platform === 'pc' && (chartType === 'bar' || chartType === 'h-bar');
  const effectiveBarMaxWidth = isPCBarType ? getPCDefaultBarMaxWidth(dataCount) : config.barWidth;
  const effectiveHBarMaxWidth = isPCBarType ? getPCDefaultBarMaxWidth(dataCount) : config.hbarBarWidth;

  let option: Record<string, unknown> = {};

  if (chartType === 'h-bar') {
    const nameTextStyle = {
      align: 'left',
      verticalAlign: 'bottom',
      padding: [0, 0, -18, 10],
    };
    const yearSet: string[] = [];

    // Legend
    const legend =
      config.legendMode === 'echarts'
        ? getEchartsLegendOption(dataset, 'horizontal', { height: '50' })
        : { show: false, selected: getSelected(dataset[0]) };

    // h-bar 标签显隐由事件驱动（legendselectchanged / dataZoom），初始不预设静态值

    // Tooltip
    const tooltip = config.tooltipEnabled ? getBaseTooltipOption(0, seriesMeasures) : { show: false };

    // xAxis 构建器
    const buildXAxis = (name: string, nameTs: typeof nameTextStyle, extra: Record<string, unknown> = {}) => ({
      ...baseYAxis,
      name,
      nameTextStyle: nameTs,
      ...(config.hbarXAxisSplitNumber ? { splitNumber: config.hbarXAxisSplitNumber } : {}),
      ...extra,
    });

    let xAxis: unknown[];
    if (uniq_units.length === 1) {
      xAxis = [buildXAxis(uniq_units[0], nameTextStyle)];
    } else {
      const secondExtra: Record<string, unknown> = {};
      if (config.hbarSecondAxisPosition) secondExtra.position = config.hbarSecondAxisPosition;
      if (config.hbarSecondAxisSplitLineHidden) secondExtra.splitLine = { show: false };
      xAxis = [
        buildXAxis(uniq_units[0], nameTextStyle),
        buildXAxis(uniq_units[1], config.hbarSecondAxisNameTextStyle as typeof nameTextStyle, secondExtra),
      ];
    }

    option = {
      color: colors,
      textStyle: baseTextStyle,
      tooltip,
      grid: {
        left: '3%',
        right: config.gridRightHBar,
        bottom: '20px',
        top: config.gridTop,
        containLabel: true,
        padding: [10, 10, 20, 10],
      },
      legend,
      dataZoom,
      xAxis,
      yAxis: [
        {
          type: 'category',
          inverse: true,
          axisTick: { show: false },
          axisLabel: {
            ...baseTextStyle,
            formatter: function (value: string, index: number) {
              return formatDateAxisLabelHBar(value, index, yearSet);
            },
          },
        },
      ],
      series: seriesMeasures.map((item: ChartSeriesItem, index: number) => ({
        type: 'bar',
        barMaxWidth: effectiveHBarMaxWidth,
        barGap: '20%',
        name: item.name,
        data: dataset.slice(1).map((row: (string | number)[]) => {
          const cat = row[0];
          const v = row[index + 1];
          return {
            value: [v, cat],
            itemStyle: {
              borderRadius: Number(v) >= 0 ? [0, borderRadius, borderRadius, 0] : [borderRadius, 0, 0, borderRadius],
            },
          };
        }),
        xAxisIndex: getYAxisIndex(item as unknown as Field, uniq_units),
        label: {
          ...baseLabel,
          show: config.hbarLabelShow,
          position: 'right',
        },
        // 高亮态 label 显隐与普通态共用阈值判断，由事件驱动动态更新
        emphasis: {
          label: { show: true },
        },
      })),
    };
  } else if (chartType === 'bar' || chartType === 'line') {
    const nameTextStyle = {
      align: 'left',
      padding: [0, 10, 0, 0],
    };
    const yearSet: string[] = [];

    // Legend
    const legend =
      config.legendMode === 'echarts'
        ? getEchartsLegendOption(dataset)
        : { show: false, selected: getSelected(dataset[0]) };

    // Tooltip
    const tooltip = config.tooltipEnabled ? getBaseTooltipOption(1, seriesMeasures) : { show: false };

    // yAxis
    let yAxis: unknown[];
    if (uniq_units.length === 1) {
      yAxis = [{ ...baseYAxis, nameTextStyle, name: uniq_units[0] }];
    } else {
      const secondNameTs = config.barLineSecondAxisNameTextStyle || nameTextStyle;
      yAxis = [
        { ...baseYAxis, nameTextStyle, name: uniq_units[0] },
        { ...baseYAxis, nameTextStyle: secondNameTs, name: uniq_units[1] },
      ];
    }

    option = {
      color: colors,
      textStyle: baseTextStyle,
      tooltip,
      grid: {
        left: '3%',
        right: config.gridRightBarLine,
        bottom: '3%',
        top: config.gridTop,
        containLabel: true,
        padding: [10, 10, 20, 10],
      },
      legend,
      dataZoom,
      yAxis,
      xAxis: [
        {
          type: 'category',
          axisTick: { show: false },
          axisLine: {
            lineStyle: {
              type: 'dashed',
              color: '#ccc',
              width: 1,
            },
          },
          axisLabel: {
            ...baseTextStyle,
            formatter: function (value: string, index: number) {
              return formatDateAxisLabelBarLine(value, index, yearSet);
            },
          },
        },
      ],
      series: seriesMeasures.map((item: ChartSeriesItem, index: number) => ({
        type: chartType,
        barMaxWidth: effectiveBarMaxWidth,
        symbolSize: 8,
        smooth: true,
        name: item.name,
        data: (dataset?.slice(1) || []).map((row: (string | number)[]) => {
          const v = row[index + 1];
          return {
            value: [row[0], v],
            itemStyle: {
              borderRadius: Number(v) >= 0 ? [borderRadius, borderRadius, 0, 0] : [0, 0, borderRadius, borderRadius],
            },
          };
        }),
        yAxisIndex: getYAxisIndex(item as unknown as Field, uniq_units),
      })),
    };
  } else if (chartType === 'pie') {
    // Legend
    const legend = config.legendMode === 'echarts' ? getEchartsLegendOption(dataset, 'vertical') : { show: false };

    option = {
      color: colors,
      textStyle: baseTextStyle,
      tooltip: getPieTooltipOption(pieUnit, dataset),
      legend,
      dataset: {
        source: getPieData(dataset),
      },
      series: [
        {
          type: 'pie',
          radius: ['50%', '80%'],
          center: config.pieCenter,
          label: {
            show: false,
            position: 'inside',
            formatter(params: commonChartParam) {
              return `${params.name}: ${formatNum(params.value[1])}${pieUnit}`;
            },
            ...baseTextStyle,
          },
        },
      ],
    };
  }

  // 柱状类图表数据更新时关闭动画：滚动时柱子直接显示，不从 0 生长；
  // 折线/饼图保留更新动画（dataZoom 平移本就不触发 series 更新动画）
  if (chartType === 'bar' || chartType === 'h-bar') {
    option.animationDurationUpdate = 0;
  }

  return option;
}

// ========================
// 柱状图悬停背景效果
// ========================

/** 单根柱子在画布上的布局矩形（宽高可能为负，表示向反方向延伸） */
interface BarItemLayout {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** mouseover 事件参数（仅提取本函数用到的字段） */
interface BarHoverEventParam {
  componentType?: string;
  seriesType?: string;
  dataIndex?: number;
}

/** 系列数据访问接口（用于读取柱子布局、索引换算） */
interface SeriesDataLike {
  count: () => number;
  getRawIndex: (idx: number) => number;
  getItemLayout: (idx: number) => unknown;
}

/** 系列模型访问接口（仅提取本函数用到的字段） */
interface SeriesModelLike {
  get: (key: string) => unknown;
  getData: () => SeriesDataLike;
}

/** 图表模型访问接口（echarts 实例的 getModel 运行时公开，但类型声明为 private，这里用结构化类型受控访问） */
interface ChartModelLike {
  getSeriesCount: () => number;
  getSeriesByIndex: (seriesIndex: number) => unknown;
}

/** 悬停背景与柱子组的留白（垂直于柱子方向），保持背景"包裹"整组柱子的观感 */
const GROUP_BG_PADDING = 4;

/** 读取柱子布局并做类型守卫，非法布局返回 null */
function getBarItemLayout(rawLayout: unknown): BarItemLayout | null {
  if (typeof rawLayout !== 'object' || rawLayout === null) return null;
  const layout = rawLayout as Record<string, unknown>;
  const { x, y, width, height } = layout;
  if (![x, y, width, height].every((item) => typeof item === 'number' && Number.isFinite(item))) {
    return null;
  }
  return { x: x as number, y: y as number, width: width as number, height: height as number };
}

/**
 * 事件参数中的 dataIndex 是原始数据索引（echarts 内部经 getRawIndex 转换），
 * dataZoom filterMode='filter' 缩放后系列数据被过滤重排，getItemLayout 需要当前数据内的索引，
 * 这里反查换算；未缩放时 getRawIndex(idx) === idx，同样成立。
 */
function resolveCurrentDataIndex(data: SeriesDataLike, rawDataIndex: number): number {
  const dataCount = data.count();
  for (let idx = 0; idx < dataCount; idx++) {
    if (data.getRawIndex(idx) === rawDataIndex) {
      return idx;
    }
  }
  return -1;
}

/** 获取图例选中状态映射（不存在时视为全部选中） */
function getLegendSelectedMap(myChart: ECharts): Record<string, boolean> {
  const chartOption = myChart.getOption() as unknown as {
    legend?: Array<{ selected?: Record<string, boolean> }> | { selected?: Record<string, boolean> };
  };
  const legendOption = chartOption.legend;
  const legendList = Array.isArray(legendOption) ? legendOption : legendOption ? [legendOption] : [];
  return legendList[0]?.selected || {};
}

/** 设置柱状图悬停背景效果（PC 和移动端共用）：背景包裹当前类目下所有可见系列的整组柱子 */
export function setupBarHoverBackground(myChart: ECharts, getChartType: () => string) {
  const backgroundGraphicId = 'bar-hover-bg';
  // 背景当前是否可见：缩放/平移会高频触发 dataZoom 事件，不可见时跳过 setOption 避免重复渲染
  let backgroundVisible = false;
  // 悬停背景绘制时缓存的图例选中态，仅在 legendselectchanged / dataZoom 事件时刷新，避免每次 mouseover 都调用 getOption()
  // 以图表实例为粒度闭包隔离，避免多图表实例间共享污染
  let cachedLegendSelected: Record<string, boolean> | null = null;
  // 初始化时缓存图例选中态
  cachedLegendSelected = getLegendSelectedMap(myChart);

  const clearBackground = () => {
    if (!backgroundVisible) return;
    backgroundVisible = false;
    myChart.setOption({
      graphic: [{ id: backgroundGraphicId, invisible: true }],
    });
  };

  myChart.on('mouseover', function (params: unknown) {
    const chartType = getChartType();
    if (chartType !== 'bar' && chartType !== 'h-bar') return;

    // 仅响应柱子本体的悬停（排除坐标轴、图例等其他目标）
    const eventParam = params as BarHoverEventParam;
    if (eventParam.componentType !== 'series' || eventParam.seriesType !== 'bar') return;

    try {
      const dataIndex = eventParam.dataIndex;
      if (typeof dataIndex !== 'number' || dataIndex < 0) return;

      // 注意：getModel() 为 ECharts 内部私有 API（类型声明中为 private），
      // 当前版本（5.6.0）可用，升级时需验证兼容性；公开 API 无法获取 series 布局信息，故此处使用私有 API。
      const chartModel = (myChart as unknown as { getModel: () => ChartModelLike }).getModel();
      const seriesCount = chartModel.getSeriesCount();
      if (seriesCount <= 0) return;
      const legendSelected = cachedLegendSelected || {};

      // 求当前类目下所有可见柱子的包围盒并集（含间隙），负值柱的宽高为负需归一化
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (let seriesIndex = 0; seriesIndex < seriesCount; seriesIndex++) {
        const seriesModel = chartModel.getSeriesByIndex(seriesIndex) as unknown as SeriesModelLike | null;
        if (!seriesModel || seriesModel.get('type') !== 'bar') continue;
        const seriesName = seriesModel.get('name');
        if (typeof seriesName === 'string' && legendSelected[seriesName] === false) continue;

        const seriesData = seriesModel.getData();
        // dataZoom 缩放后系列数据被过滤重排，事件 dataIndex（原始索引）需换算为当前数据内索引
        const currentIndex = resolveCurrentDataIndex(seriesData, dataIndex);
        if (currentIndex < 0) continue;

        const layout = getBarItemLayout(seriesData.getItemLayout(currentIndex));
        if (!layout) continue;

        const x1 = Math.min(layout.x, layout.x + layout.width);
        const x2 = Math.max(layout.x, layout.x + layout.width);
        const y1 = Math.min(layout.y, layout.y + layout.height);
        const y2 = Math.max(layout.y, layout.y + layout.height);
        minX = Math.min(minX, x1);
        minY = Math.min(minY, y1);
        maxX = Math.max(maxX, x2);
        maxY = Math.max(maxY, y2);
      }
      if (minX === Infinity || minY === Infinity || maxX === -Infinity || maxY === -Infinity) return;

      // 纵向柱状图（bar）沿水平方向留白，横向柱状图（h-bar）沿垂直方向留白
      const isVerticalBar = chartType === 'bar';
      const x = isVerticalBar ? minX - GROUP_BG_PADDING : minX;
      const y = isVerticalBar ? minY : minY - GROUP_BG_PADDING;
      const width = isVerticalBar ? maxX - minX + GROUP_BG_PADDING * 2 : maxX - minX;
      const height = isVerticalBar ? maxY - minY : maxY - minY + GROUP_BG_PADDING * 2;

      myChart.setOption({
        graphic: [
          {
            id: backgroundGraphicId,
            type: 'rect',
            shape: { x, y, width, height },
            style: { fill: '#F0F0F0', stroke: 'none', lineWidth: 0, borderRadius: 4 },
            z: -1,
            silent: true,
            invisible: false,
          },
        ],
      });
      backgroundVisible = true;
    } catch {
      // 悬停背景绘制失败时静默降级，不影响图表主流程
      backgroundVisible = false;
    }
  });

  myChart.on('mouseout', function () {
    const chartType = getChartType();
    if (chartType === 'bar' || chartType === 'h-bar') {
      clearBackground();
    }
  });

  // 缩放/平移时柱子位置随之变化，清除旧背景避免残留错位，同时刷新图例缓存
  myChart.on('dataZoom', function () {
    cachedLegendSelected = getLegendSelectedMap(myChart);
    const chartType = getChartType();
    if (chartType === 'bar' || chartType === 'h-bar') {
      clearBackground();
    }
  });

  // 图例切换时刷新缓存
  myChart.on('legendselectchanged', function () {
    cachedLegendSelected = getLegendSelectedMap(myChart);
  });
}
