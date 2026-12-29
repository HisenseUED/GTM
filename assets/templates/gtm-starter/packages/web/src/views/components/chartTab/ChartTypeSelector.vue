<template>
  <div :class="$style.chartTabsWrap">
    <HoverButton
      @click="hasRows ? toggleChartTabs() : undefined"
      :tooltip="hasRows ? '' : disabledTooltip"
      placement="top"
    >
      <div :class="$style.triggerButton">
        <SvgImg :name="`ico-${type}${hasRows ? '-green' : ''}`" width="16" height="12" />
        <div :class="$style.triggerDivider"></div>
        <SvgImg :class="[$style.arrowDown, { [$style.rotate]: showChartTabs }]" name="ico-arrow-down" :size="10" />
      </div>
    </HoverButton>
    <transition name="dropdown-fade">
      <div
        v-show="showChartTabs || showGuide"
        :class="$style.chartTabDropdown"
        :style="{ left: dropdownLeft }"
      >
        <ChartTab
          :type="type"
          :chart-show-flag="chartShowFlag"
          :pie-show-flag="pieShowFlag"
          :dimensions-length="dimensionsLength"
          :formatted-data-rows-length="rowsLength"
          :show-overlay="showChartTabs"
          @type-change="handleTypeChange"
          @hide="hideChartTabs"
        />
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import ChartTab from './ChartTab.vue';
import HoverButton from '@/components/common/HoverButton/index.vue';

interface Props {
  /** 当前图表类型 */
  type: string;
  /** 是否有数据行（控制图标绿色/灰色 + 禁用态） */
  hasRows: boolean;
  /** 图表是否可展示 */
  chartShowFlag: boolean;
  /** 饼图是否可展示 */
  pieShowFlag: boolean;
  /** 维度数量 */
  dimensionsLength: number;
  /** 数据行数 */
  rowsLength: number;
  /** 禁用态提示文字 */
  disabledTooltip?: string;
  /** 是否显示引导覆盖（Web 端新手引导） */
  showGuide?: boolean;
  /** 下拉面板 left 偏移量（Web 默认 0，Mobile 传 75px） */
  dropdownLeft?: string;
}

withDefaults(defineProps<Props>(), {
  disabledTooltip: '没有可展示的图表',
  showGuide: false,
  dropdownLeft: '0',
});

const emit = defineEmits<{
  (e: 'type-change', type: string): void;
}>();

const showChartTabs = ref(false);

const toggleChartTabs = () => {
  showChartTabs.value = !showChartTabs.value;
};

const hideChartTabs = () => {
  showChartTabs.value = false;
};

const handleTypeChange = (ty: string) => {
  showChartTabs.value = false;
  emit('type-change', ty);
};
</script>

<style lang="less" module>
@import '@/styles/variable.less';

.chartTabsWrap {
  position: relative;
}

.triggerButton {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  width: 48px;
  height: 24px;
  padding: 6px 5px;
  background-color: @content-background;
  border-radius: 4px;
  > * {
    flex-shrink: 0;
  }
}

.triggerDivider {
  width: 0;
  height: 14px;
  border-left: 1px solid @common-gray;
}

.arrowDown {
  transition: transform 0.3s ease;
	color:@black;
}

.rotate {
  transform: rotate(180deg);
}

.chartTabDropdown {
  position: absolute;
  top: 100%;
  margin-top: 4px;
  z-index: 100;
  transform-origin: top center;
}

/* 下拉菜单动画效果 */
:global(.dropdown-fade-enter-active) {
  transition: all 0.12s ease-out;
}

:global(.dropdown-fade-leave-active) {
  transition: all 0.08s ease-in;
}

:global(.dropdown-fade-enter-from),
:global(.dropdown-fade-leave-to) {
  opacity: 0;
  transform: scaleY(0.9);
}
</style>
