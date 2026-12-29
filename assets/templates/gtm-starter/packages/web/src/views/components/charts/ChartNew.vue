<!--
 * @LastEditors: GTM
 * @LastEditTime: 2025-07-01 15:35:03
 -->
<script lang="ts" setup>
import * as echarts from 'echarts';
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { setChartHeight, getSelected, PC_DEFAULT_VISIBLE_CATEGORY_COUNT } from '@chatbi/shared/utils/dataResolve/chartUtil';
import {
  preprocessChartData,
  generateChartOption,
  setupBarHoverBackground,
  PC_PLATFORM_CONFIG,
  getHBarVisibleCount,
  HBAR_LABEL_VISIBLE_THRESHOLD,
} from '@chatbi/shared/composables/useChartOption';
import type { ECharts } from 'echarts';

// ========================
// Props 定义
// ========================

const props = defineProps({
  data: {
    type: Object,
    required: true,
  },
  chartType: {
    type: String,
    required: true,
  },
});

// ========================
// 数据预处理（共享逻辑）
// ========================
const { measures, uniq_units, pieUnit, dataset, seriesMeasures } = preprocessChartData(
  props.data.formattedFields,
  props.data.formatNumRows,
  props.data.chartType,
);

// ========================
// 图表高度响应式变量
// ========================
const chartHeight = ref('320px');

// ========================
// 原生滚动条 + 双向同步
// ========================
const horizontalScrollbarRef = ref<HTMLElement | null>(null);
const verticalScrollbarRef = ref<HTMLElement | null>(null);
/** 滚动条 inner 最大倍数（thumb 最小占比 1/20 = 5%），防止缩放时 thumb 无限缩小 */
const MAX_SCROLLBAR_INNER_RATIO = 20;

/** 滚动方向配置：h-bar 使用纵向滚动，bar/line 使用横向滚动 */
interface ScrollDir {
  scrollProp: 'scrollTop' | 'scrollLeft';
  sizeProp: 'scrollHeight' | 'scrollWidth';
  clientProp: 'clientHeight' | 'clientWidth';
  cssProp: 'height' | 'width';
}
const SCROLL_DIR: Record<'vertical' | 'horizontal', ScrollDir> = {
  vertical: { scrollProp: 'scrollTop', sizeProp: 'scrollHeight', clientProp: 'clientHeight', cssProp: 'height' },
  horizontal: { scrollProp: 'scrollLeft', sizeProp: 'scrollWidth', clientProp: 'clientWidth', cssProp: 'width' },
};

/** 清理 DOM 滚动条和 ECharts dataZoom 事件监听器，防止内存泄漏 */
let domScrollHandler: ((evt: Event) => void) | null = null;
let dataZoomHandler: ((params: unknown) => void) | null = null;
let legendSelectHandler: ((params: unknown) => void) | null = null;

/** 当前图例选中状态，用于计算实际可见的 series 数量 */
const legendSelected = ref<Record<string, boolean>>(getSelected(dataset[0]) || {});

function cleanupDomScrollbar() {
  // 同时清理两个滚动条容器，防止 chartType 切换后旧监听器残留
  if (horizontalScrollbarRef.value && domScrollHandler) {
    horizontalScrollbarRef.value.removeEventListener('scroll', domScrollHandler);
  }
  if (verticalScrollbarRef.value && domScrollHandler) {
    verticalScrollbarRef.value.removeEventListener('scroll', domScrollHandler);
  }
  domScrollHandler = null;
  if (myChart && dataZoomHandler) {
    myChart.off('dataZoom', dataZoomHandler);
    dataZoomHandler = null;
  }
  if (myChart && legendSelectHandler) {
    myChart.off('legendselectchanged', legendSelectHandler);
    legendSelectHandler = null;
  }
}

/** 防止 DOM scroll ↔ ECharts dataZoom 循环更新 */
let syncingFromDom = false;
/** 防止 ECharts → DOM 同步滚动条位置时触发 scroll 事件反向 dispatch */
let syncingFromECharts = false;
/** 记录上一次 dataZoom 的 start/end，用于区分缩放（窗口大小变）和平移（窗口大小不变） */
let prevZoomStart = 0;
let prevZoomEnd = 100;
/** 记录上一次 h-bar 数值标签显隐状态，仅跨阈值时才 setOption，避免高频 dataZoom 事件下频繁全量更新 */
let lastShowLabels: boolean | null = null;
/** 记录上一次 h-bar 多选系列状态，多选↔单选切换时同步更新高亮态 label 显隐 */
let lastMultiSeriesSelected: boolean | null = null;
/** 标记用户交互后 barMaxWidth 已统一为 '50%'，不再恢复动态值 */
let barMaxWidthNormalized = false;

/** 判断是否为横向条形图 */
const isHBar = computed(() => props.chartType === 'h-bar');

/** 当前 dataZoom end 值（随用户缩放/平移动态更新） */
const currentZoomEnd = ref(100);

/** 判断横向滚动条是否需要显示（数据全部可见时隐藏；PC 端恒为百分比模式，无需处理索引模式） */
const showHorizontalScrollbar = computed(() => {
  if (isHBar.value) return false;
  if (!dataset?.length) return false;
  // 百分比模式：当前 end < 100 时需要滚动
  return currentZoomEnd.value < 100;
});

/** 判断纵向滚动条是否需要显示（数据全部可见时隐藏） */
const showVerticalScrollbar = computed(() => {
  if (!isHBar.value) return false;
  if (!dataset?.length) return false;
  return currentZoomEnd.value < 100;
});

/** 判断 dataZoom 事件是平移还是缩放，仅平移时同步滚动条；缩放时更新 visibleSize */
function isPanEvent(start: number, end: number, visibleSizeRef: { value: number }): boolean {
  const prevSize = prevZoomEnd - prevZoomStart;
  const curSize = end - start;
  // 窗口大小变化超过 0.01% 视为缩放；阈值过小会导致小步滚轮被误判为平移，
  // 缓存的 visibleSize 与实际窗口脱节，进而把图表撑大/拉偏
  if (Math.abs(curSize - prevSize) > 0.01) {
    // 缩放事件：更新可见窗口大小，供后续滚动条平移使用
    visibleSizeRef.value = curSize;
    prevZoomStart = start;
    prevZoomEnd = end;
    return false;
  }
  prevZoomStart = start;
  prevZoomEnd = end;
  return true;
}

/** 从 ECharts 实例获取当前 dataZoom 的 start/end */
function getCurrentDataZoomState(): { start: number; end: number } {
  if (!myChart) return { start: 0, end: 100 };
  const option = myChart.getOption() as Record<string, unknown>;
  const dataZoomArr = option.dataZoom as Array<{ start?: number; end?: number }> | undefined;
  const dz = dataZoomArr?.[0];
  return {
    start: dz?.start ?? 0,
    end: dz?.end ?? 100,
  };
}

/** 获取当前实际可见的 series 数量（考虑图例筛选） */
function getVisibleSeriesCount(): number {
  if (!seriesMeasures?.length) return 0;
  const selected = legendSelected.value;
  return seriesMeasures.filter((item) => selected[item.name] !== false).length || 1;
}

/** 用户缩放/平移后将 barMaxWidth 统一为 '50%'（仅首次触发，后续跳过） */
function normalizeBarMaxWidth() {
  if (barMaxWidthNormalized || !myChart) return;
  if (props.chartType !== 'bar' && props.chartType !== 'h-bar') return;
  const dataCount = dataset?.length ? dataset.length - 1 : 0;
  // N >= 30 时初始值已是 '50%'，无需额外 setOption
  if (dataCount >= PC_DEFAULT_VISIBLE_CATEGORY_COUNT) return;
  // 仅在实际执行归一化后才置标志位，避免 N<30 场景下后续 dataZoom 被跳过
  barMaxWidthNormalized = true;
  const option = myChart.getOption() as Record<string, unknown>;
  const series = option.series as Array<Record<string, unknown>> | undefined;
  if (!series) return;
  myChart.setOption({
    series: series.map(() => ({ barMaxWidth: '50%' })),
  });
}

/** h-bar 缩放/平移/图例变化时动态更新数值标签显隐，防止类别过多时重叠 */
function updateHBarLabelVisibility() {
  if (!isHBar.value || !myChart || !dataset?.length) return;
  const currentZoom = getCurrentDataZoomState();
  const visibleSeriesCount = getVisibleSeriesCount();
  const visibleCount = getHBarVisibleCount(dataset, currentZoom, visibleSeriesCount);
  // 多选系列时右侧数值彻底隐藏（tooltip 白色卡片已展示全部系列数值），单选时按阈值防重叠
  const multiSeriesSelected = visibleSeriesCount > 1;
  const showLabels = !multiSeriesSelected && visibleCount <= HBAR_LABEL_VISIBLE_THRESHOLD;
  // 未跨阈值且多选状态未变时跳过 getOption/setOption，避免拖动/滚轮期间频繁全量更新
  if (showLabels === lastShowLabels && multiSeriesSelected === lastMultiSeriesSelected) return;
  lastShowLabels = showLabels;
  lastMultiSeriesSelected = multiSeriesSelected;
  const option = myChart.getOption() as Record<string, unknown>;
  const series = option.series as Array<{ label?: { show?: boolean } }> | undefined;
  if (!series) return;
  myChart.setOption({
    series: series.map(() => ({
      label: { show: showLabels },
      // 高亮态 label 同步显隐：多选时悬停行也不展示右侧数值
      emphasis: { label: { show: !multiSeriesSelected } },
    })),
  });
}

/** 滚动条 inner 占位尺寸：按可见比例换算，上限为容器尺寸 × MAX_SCROLLBAR_INNER_RATIO */
function calcScrollbarInnerSize(containerSize: number, visibleSize: number): number {
  return Math.min((containerSize / visibleSize) * 100, containerSize * MAX_SCROLLBAR_INNER_RATIO);
}

/** 初始化 DOM 滚动条，与 ECharts dataZoom 双向同步 */
function initDomScrollbar() {
  const scrollbar = isHBar.value ? verticalScrollbarRef.value : horizontalScrollbarRef.value;
  if (!scrollbar || !myChart) return;

  // 注册前先清理旧监听器，防止 watch(chartType) 重复调用时累积
  cleanupDomScrollbar();

  // 从 ECharts 实例获取当前实际缩放状态，避免用初始配置把 currentZoomEnd 冲回 100
  const currentZoom = getCurrentDataZoomState();
  // 使用可变引用，缩放时由 isPanEvent 更新
  const visibleSize = { value: currentZoom.end - currentZoom.start };

  // 初始化缩放状态，避免首次 dataZoom 事件误判；同时重置标签显隐缓存（setOption(true) 已重建标签状态）
  prevZoomStart = currentZoom.start;
  prevZoomEnd = currentZoom.end;
  currentZoomEnd.value = currentZoom.end;
  lastShowLabels = null;
  lastMultiSeriesSelected = null;

  // h-bar 使用纵向滚动条，bar/line 使用横向滚动条
  const dir = isHBar.value ? SCROLL_DIR.vertical : SCROLL_DIR.horizontal;
  // inner 元素在容器隐藏时可能还拿不到，先声明，等容器可见后再赋值
  let inner: HTMLElement | null = null;

  // DOM scroll → ECharts dataZoom
  const onDomScroll = () => {
    if (syncingFromDom || syncingFromECharts || !myChart) return;
    const maxScroll = scrollbar[dir.sizeProp] - scrollbar[dir.clientProp];
    if (maxScroll <= 0) return;
    const scrollPercent = (scrollbar[dir.scrollProp] / maxScroll) * 100;
    const newStart = (scrollPercent / 100) * (100 - visibleSize.value);
    syncingFromDom = true;
    myChart.dispatchAction({
      type: 'dataZoom',
      start: newStart,
      end: newStart + visibleSize.value,
    });
    // requestAnimationFrame 延迟复位，确保 dataZoom 事件处理完再开放，避免 ECharts 异步派发事件时标志已复位导致反向同步
    requestAnimationFrame(() => {
      syncingFromDom = false;
    });
  };
  scrollbar.addEventListener('scroll', onDomScroll, { passive: true });
  domScrollHandler = onDomScroll;

  // ECharts dataZoom → DOM scroll
  const onDataZoom = (params: unknown) => {
    // 用户交互后统一柱宽为 '50%'（首次触发后不再重复）
    normalizeBarMaxWidth();
    const p = params as Record<string, unknown>;
    const batch = p.batch as Array<{ start?: number; end?: number }> | undefined;
    const start = batch?.[0]?.start ?? (p.start as number) ?? 0;
    const end = batch?.[0]?.end ?? (p.end as number) ?? 100;
    const isPan = isPanEvent(start, end, visibleSize);
    // 同步当前缩放 end 值，驱动滚动条显隐（必须在守卫之前更新，DOM 滚动触发的 dataZoom 也需刷新显隐状态）
    currentZoomEnd.value = end;
    // h-bar 动态控制数值标签显隐
    updateHBarLabelVisibility();
    if (syncingFromDom) return;
    // 缩放/平移都更新 inner 尺寸，使滚动条 thumb 长度反映可见比例
    if (inner) {
      const currentContainerSize = scrollbar[dir.clientProp];
      if (currentContainerSize > 0 && visibleSize.value > 0) {
        inner.style[dir.cssProp] = `${calcScrollbarInnerSize(currentContainerSize, visibleSize.value)}px`;
      }
    }
    if (!isPan) return;
    const maxScroll = scrollbar[dir.sizeProp] - scrollbar[dir.clientProp];
    if (maxScroll <= 0) return;
    const maxStart = 100 - visibleSize.value;
    syncingFromECharts = true;
    scrollbar[dir.scrollProp] = maxStart > 0 ? (start / maxStart) * maxScroll : 0;
    // requestAnimationFrame 与浏览器渲染周期对齐，确保 scroll 事件消费完标志后再重置，避免反向同步循环
    requestAnimationFrame(() => {
      syncingFromECharts = false;
    });
  };
  myChart.on('dataZoom', onDataZoom);
  dataZoomHandler = onDataZoom;

  // 图例选中变化时，重新计算实际可见 series 数量并更新标签显隐
  const onLegendSelectChanged = (params: unknown) => {
    const p = params as Record<string, unknown>;
    if (p.selected) {
      legendSelected.value = { ...(p.selected as Record<string, boolean>) };
      updateHBarLabelVisibility();
    }
  };
  myChart.on('legendselectchanged', onLegendSelectChanged);
  legendSelectHandler = onLegendSelectChanged;

  // 初始化一次标签显隐（基于当前图例选中状态）
  updateHBarLabelVisibility();

  // 容器隐藏时无法计算尺寸，跳过 inner 初始化；等显示后会再次调用 initDomScrollbar
  const containerSize = scrollbar[dir.clientProp];
  if (containerSize <= 0) return;
  inner = scrollbar.querySelector('.chart-scrollbar-inner') as HTMLElement;
  // inner 尺寸随缩放联动，上限为 container × MAX_SCROLLBAR_INNER_RATIO
  if (inner && visibleSize.value > 0) {
    inner.style[dir.cssProp] = `${calcScrollbarInnerSize(containerSize, visibleSize.value)}px`;
  }
}

// 滚动条从隐藏变为显示时，重新初始化 DOM 滚动条
watch([showHorizontalScrollbar, showVerticalScrollbar], ([horizontalVisible, verticalVisible]) => {
  if ((horizontalVisible || verticalVisible) && myChart) {
    nextTick(() => initDomScrollbar());
  }
});

watch(
  () => props.chartType,
  (newValue) => {
    if (!dataset?.length) return;
    chartHeight.value = setChartHeight(newValue, dataset);
    // 图表类型切换时重置柱宽标记，新图表以动态 barMaxWidth 初始化
    barMaxWidthNormalized = false;
    nextTick(() => {
      const option = generateChartOption(
        newValue,
        dataset,
        seriesMeasures,
        measures,
        uniq_units,
        pieUnit,
        PC_PLATFORM_CONFIG,
      );
      myChart?.resize();
      myChart?.setOption(option, true);
      initDomScrollbar();
    });
  },
  { deep: true },
);

// ========================
// 初始化图表
// ========================

const chartDom = ref<HTMLElement | null>(null);
let myChart: ECharts | null = null;

onMounted(async () => {
  chartHeight.value = setChartHeight(props.chartType, dataset);
  await nextTick();
  myChart = echarts.init(chartDom.value, null, {
    renderer: 'canvas',
    useCoarsePointer: true,
  });
  if (dataset?.length) {
    const option = generateChartOption(
      props.chartType,
      dataset,
      seriesMeasures,
      measures,
      uniq_units,
      pieUnit,
      PC_PLATFORM_CONFIG,
    );
    myChart.setOption(option);
  }

  // 柱状图悬停背景效果（共享逻辑）
  setupBarHoverBackground(myChart, () => props.chartType);

  // 初始化 DOM 滚动条双向同步
  initDomScrollbar();
});

// 组件卸载时清理事件监听器和 ECharts 实例
onBeforeUnmount(() => {
  cleanupDomScrollbar();
  myChart?.dispose();
  myChart = null;
});
</script>

<template>
  <div class="chart-wrap">
    <div class="chart-container">
      <div ref="chartDom" class="chart-dom" :style="{ width: '100%', height: chartHeight }" />
      <!-- h-bar: 纵向滚动条（右侧），高度与图表同步，数据全部可见时隐藏 -->
      <div
        v-show="showVerticalScrollbar"
        ref="verticalScrollbarRef"
        class="chart-scrollbar chart-scrollbar-vertical"
        :style="{ height: chartHeight }"
      >
        <div class="chart-scrollbar-inner" />
      </div>
    </div>
    <!-- bar/line: 横向滚动条（底部），数据全部可见时隐藏 -->
    <div
      v-show="showHorizontalScrollbar"
      ref="horizontalScrollbarRef"
      class="chart-scrollbar chart-scrollbar-horizontal"
    >
      <div class="chart-scrollbar-inner" />
    </div>
  </div>
</template>

<style lang="less" scoped>
.chart-wrap {
  width: 100%;
}

.chart-container {
  display: flex;
  width: 100%;
}

.chart-dom {
  flex: 1;
  touch-action: pan-y;
  -webkit-overflow-scrolling: touch; /* iOS惯性滚动 */
}

.no-pointer-events {
  pointer-events: none;
}

.custom-tooltip {
  padding: 10px;
  background: #fff;
  border-radius: 4px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
}

.tooltip-header {
  font-weight: bold;
  margin-bottom: 8px;
}

.tooltip-explanation {
  margin-top: 8px;
  color: #666;
  font-size: 12px;
}

/* 滚动条基础样式：复用公共 .custom-scrollbar mixin（thumb/hover 色随全局规范），标准属性渐进增强 */
.chart-scrollbar {
  .custom-scrollbar();
  scrollbar-width: thin;
  scrollbar-color: @common-light-gray transparent;
}

/* 横向滚动条（bar/line 底部） */
.chart-scrollbar-horizontal {
  width: 100%;
  height: 10px;
  overflow-x: auto;
  overflow-y: hidden;

  /* 横向滚动条的 thumb 尺寸由 height 控制（mixin 仅设置 width） */
  &::-webkit-scrollbar {
    height: 6px;
  }
}

/* 纵向滚动条（h-bar 右侧），高度与图表同步（模板绑定 chartHeight，不在此处写死） */
.chart-scrollbar-vertical {
  width: 10px;
  overflow-x: hidden;
  overflow-y: auto;
  flex-shrink: 0;
}

/* 内部占位元素，尺寸由 JS 动态设置 */
.chart-scrollbar-inner {
  height: 1px;
  width: 1px;
}
</style>
