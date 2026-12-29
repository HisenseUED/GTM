<template>
  <div ref="chartRef" :class="$style.chart" role="img" :aria-label="ariaLabel" />
</template>

<script setup lang="ts">
/*
 * @Description: ECharts 基础封装：按需初始化、option 变更重绘、容器尺寸自适应
 */
import { onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import * as echarts from 'echarts';
import type { EChartsOption } from 'echarts';

interface Props {
  option: EChartsOption; // 图表配置（容器高度由父级样式决定）
  ariaLabel?: string; // 无障碍描述
}

const props = withDefaults(defineProps<Props>(), { ariaLabel: '图表' });

// 容器
const chartRef = ref<HTMLElement | null>(null);
// 图表实例
const chart = shallowRef<echarts.ECharts | null>(null);
// 尺寸监听
let observer: ResizeObserver | null = null;

watch(
  () => props.option,
  (option) => {
    chart.value?.setOption(option, true);
  },
  { deep: true },
);

onMounted(() => {
  if (!chartRef.value) {
    return;
  }
  chart.value = echarts.init(chartRef.value);
  chart.value.setOption(props.option);
  observer = new ResizeObserver(() => chart.value?.resize());
  observer.observe(chartRef.value);
});

onBeforeUnmount(() => {
  observer?.disconnect();
  chart.value?.dispose();
});
</script>

<style module lang="less">
// 容器缩小时画布不得撑开父级：min-width 0 + 裁剪溢出，尺寸变化由 ResizeObserver 触发重绘
.chart {
  width: 100%;
  min-width: 0;
  height: 100%;
  min-height: 200px;
  overflow: hidden;
}
</style>
