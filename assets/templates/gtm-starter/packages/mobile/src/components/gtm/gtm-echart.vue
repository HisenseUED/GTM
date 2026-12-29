<template>
  <div ref="chartRef" :class="$style.chart" role="img" :aria-label="ariaLabel" />
</template>

<script setup lang="ts">
/*
 * @Description: 移动端 ECharts 封装：option 变更重绘、容器尺寸自适应（高度由父级样式决定）
 */
import { onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import * as echarts from 'echarts';
import type { EChartsOption } from 'echarts';

interface Props {
  option: EChartsOption; // 图表配置
  ariaLabel?: string; // 无障碍描述
}

const props = withDefaults(defineProps<Props>(), { ariaLabel: '图表' });

// 容器
const chartRef = ref<HTMLElement | null>(null);
// 实例
const chart = shallowRef<echarts.ECharts | null>(null);
// 尺寸监听
let observer: ResizeObserver | null = null;

watch(
  () => props.option,
  (option) => chart.value?.setOption(option, true),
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
.chart {
  width: 100%;
  height: 100%;
}
</style>
