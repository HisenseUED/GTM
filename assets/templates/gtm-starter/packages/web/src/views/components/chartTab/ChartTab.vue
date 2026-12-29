<template>
  <div :class="$style['chart-tabs-container']">
    <!-- 全屏蒙层，点击隐藏ChartTab -->
    <div v-if="showOverlay" :class="$style['chart-tabs-overlay']" @click="handleOverlayClick"></div>
    <!-- ChartTab内容区域 -->
    <div :class="$style['chart-tabs']" id="step-switch-button">
      <div
        v-for="item in tabs"
        :key="item.name"
        :class="[$style['tab-item'], { [$style['active']]: type === item.type }]"
        @click="item.clickable ? changeType(item.type) : ''"
      >
        <SvgImg v-if="item.clickable" :name="item.icon" :class="$style['tab-icon']" :size="20" />
        <HoverButton v-else :tooltip="'无法切换' + $t(item.title)" placement="top">
          <SvgImg :name="item.iconDisable" :class="$style['tab-icon']" :size="20" />
        </HoverButton>
        <div :class="$style['item-title']">{{ $t(item.title) }}</div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive } from 'vue';
// 图表类型枚举常量
const CHART_TYPE = {
  TABLE: 'table',
  LINE: 'line',
  PIE: 'pie',
  CARD: 'card',
  H_BAR: 'h-bar',
  BAR: 'bar',
  TOP: 'top',
} as const;

interface Props {
  type: string;
  chartShowFlag: boolean;
  pieShowFlag: boolean;
  dimensionsLength: number;
  formattedDataRowsLength: number;
  showOverlay?: boolean;
}

interface Emit {
  (e: 'type-change', type: string): void;
  (e: 'hide'): void;
}

const props = defineProps<Props>();
const emit = defineEmits<Emit>();
const tabs = reactive([
  {
    name: 'card',
    title: 'data.induce',
    icon: 'ico-card-green',
    iconDisable: 'ico-card',
    type: CHART_TYPE.CARD,
    clickable: props.formattedDataRowsLength === 1,
  },
  {
    name: 'table',
    title: 'data.table',
    icon: 'ico-table-green',
    iconDisable: 'ico-table',
    type: CHART_TYPE.TABLE,
    clickable: true,
  },
  {
    name: 'bar',
    title: 'data.bar',
    icon: 'ico-bar-green',
    iconDisable: 'ico-bar',
    type: CHART_TYPE.BAR,
    clickable: props.chartShowFlag,
  },
  {
    name: 'h-bar',
    title: 'data.hBar',
    icon: 'ico-h-bar-green',
    iconDisable: 'ico-h-bar',
    type: CHART_TYPE.H_BAR,
    clickable: props.chartShowFlag,
  },
  {
    name: 'line',
    title: 'data.line',
    icon: 'ico-line-green',
    iconDisable: 'ico-line',
    type: CHART_TYPE.LINE,
    clickable: props.chartShowFlag,
  },
  {
    name: 'pie',
    title: 'data.pie',
    icon: 'ico-pie-green',
    iconDisable: 'ico-pie',
    type: CHART_TYPE.PIE,
    clickable: props.chartShowFlag && props.pieShowFlag,
  },
]);
const changeType = (newType: string) => {
  emit('type-change', newType);
};

const handleOverlayClick = () => {
  emit('hide');
};
</script>
<style module lang="less">
.chart-tabs-container {
  position: relative;
  z-index: 10;
}

.chart-tabs-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 1;
}

.chart-tabs {
  position: absolute;
  left: -75px;
  top: 5px;
  display: flex;
  justify-content: flex-start;
  flex-wrap: wrap;
  gap: 14px 18px;
  width: 198px;
  height: 156px;
  z-index: 2;
  background: #ffffff;
  padding: 15px 18px;
  border-radius: 8px;
  box-shadow: 0px 4px 10px 0px rgba(0, 0, 0, 0.16);
  user-select: none;
  .tab-item {
    width: 42px;
    height: 56px;
    border-radius: 4px;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    align-items: center;
    cursor: pointer;
    .item-title {
      font-size: 12px;
      font-weight: normal;
      line-height: 200%;
      color: #3d3d3d;
    }
  }
  .active {
    background: #ebfafa;
    box-sizing: border-box;
    border: 0.7px solid #00aaa6;
  }
}
</style>
