<template>
  <div :class="$style.block">
    <div :class="[$style.row, stacked && $style.stacked]">
      <span :class="$style.title">{{ title }}</span>
      <span :class="$style.sub">{{ subtitleText }}</span>
    </div>
    <div :class="$style.chartBox">
      <gtm-echart v-if="hasData" :option="option" :class="$style.chart" :aria-label="`${title}折线图`" />
      <span v-else :class="$style.empty">暂无近7日趋势数据</span>
    </div>
  </div>
</template>
<script setup lang="ts">
/*
 * @Description: 证据链「七日底价走势」：我品为每日最新更新底价，竞品为每日最新更新底价（悬浮显示到手价）
 */
import { computed } from 'vue';
import { buildEvidenceTrendOption, hasTrendData } from '@chatbi/shared/utils/gtm-evidence-trend';
import type { IEvidenceTrendPoint } from '@chatbi/shared/types/gtm';
import GtmEchart from './gtm-echart.vue';

interface Props {
  points?: IEvidenceTrendPoint[]; // 趋势点
  skuId?: string; // SKU（有则展示在副标题）
  seriesLabel: string; // 悬浮显示的价格口径
  title?: string; // 标题（我品价格详情为「七日底价趋势」）
  subtitle?: string; // 副标题（不传时为「SKU xxx · 近7日最新更新底价」）
  stacked?: boolean; // 副标题放在标题下方（我品价格详情卡片）
}

const props = withDefaults(defineProps<Props>(), { points: undefined, skuId: '', title: '七日底价走势', subtitle: '', stacked: false });

// 是否有可画数据
const hasData = computed(() => hasTrendData(props.points));
// 副标题
const subtitleText = computed(
  () => props.subtitle || `${props.skuId ? `SKU ${props.skuId} · ` : ''}近7日最新更新底价`,
);
// 图表配置
const option = computed(() => buildEvidenceTrendOption(props.points || [], props.seriesLabel));
</script>
<style module lang="less">
.block {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.stacked {
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
}
.title {
  font-size: @gtm-font-14;
  font-weight: 600;
  color: @gtm-text-1;
}
.sub {
  font-size: @gtm-font-14;
  color: @gtm-text-3;
}
// 图表容器：高 180，圆角 12，浅边框
.chartBox {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 180px;
  border: 1px solid @gtm-border-2;
  border-radius: @gtm-radius-12;
}
.chart {
  height: 100%;
  min-height: 0;
}
.empty {
  font-size: @gtm-font-14;
  color: @gtm-text-3;
}
</style>
