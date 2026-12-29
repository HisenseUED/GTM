<template>
  <section :class="$style.section">
    <h3 :class="$style.title">{{ title }}</h3>
    <span :class="$style.sub">{{ subtitleText }}</span>
    <div :class="$style.chartBox">
      <gtm-echart v-if="hasData" :option="option" :class="$style.chart" :aria-label="`${title}折线图`" />
      <span v-else :class="$style.empty">暂无近7日趋势数据</span>
    </div>
  </section>
</template>
<script setup lang="ts">
/*
 * @Description: 移动端证据链「七日底价走势」：点击折线上的点查看当日价格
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
}

const props = withDefaults(defineProps<Props>(), { points: undefined, skuId: '', title: '七日底价走势', subtitle: '' });

// 是否有可画数据
const hasData = computed(() => hasTrendData(props.points));
// 副标题
const subtitleText = computed(
  () => props.subtitle || `${props.skuId ? `SKU ${props.skuId} · ` : ''}近7日最新更新底价`,
);
// 图表配置（紧凑）
const option = computed(() => buildEvidenceTrendOption(props.points || [], props.seriesLabel, true));
</script>
<style module lang="less">
.section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
// 区块标题：16px 中粗（与「页面与数据证据」一致）
.title {
  margin: 0;
  padding: 0 4px;
  font-size: @gtm-font-16;
  font-weight: 500;
  line-height: 24px;
  color: @gtm-text-1;
}
.sub {
  padding: 0 4px;
  font-size: @gtm-font-12;
  color: @gtm-text-3;
}
// 图表容器：白底圆角 12 / 高 200
.chartBox {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 200px;
  background: @gtm-white;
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
