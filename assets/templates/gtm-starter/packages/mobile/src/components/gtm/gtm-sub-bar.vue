<template>
  <div :class="$style.bar">
    <!-- 时间周期（Figma Segmented：日期图标 + 标签 + 当前值；选中后隐藏标签，仅显示主色日期） -->
    <button type="button" :class="$style.period" @click="handlePeriodClick">
      <gtm-icon :src="dateActiveIcon" :size="12" />
      <span :class="$style.periodValue">{{ displayText }}</span>
    </button>
    <!-- 筛选（Figma FilterBar-btn；选中后图标与文字为主色） -->
    <button type="button" :class="[$style.filter, filterCount && $style.filterActive]" @click="emit('filter')">
      <gtm-icon :src="filterCount ? filterActiveIcon : filterIcon" :size="12" />
      筛选<template v-if="filterCount">({{ filterCount }})</template>
    </button>

    <gtm-period-sheet
      v-if="!customText"
      v-model:show="periodVisible"
      :title="periodTitle"
      :model-value="period"
      @confirm="emit('update:period', $event)"
    />
  </div>
</template>

<script setup lang="ts">
/*
 * @Description: 页面二级筛选条（Figma 移动端/菜单栏下方）：时间周期 + 筛选按钮；选择后由页面触发查询
 */
import { computed, ref } from 'vue';
import { getPeriodLabel } from '@chatbi/shared/utils/gtm-format';
import type { IPeriodValue } from '@chatbi/shared/types/gtm';
import dateActiveIcon from '@/assets/date-active.png';
import filterIcon from '@/assets/filter.png';
import filterActiveIcon from '@/assets/filter-active.png';
import GtmIcon from './gtm-icon.vue';
import GtmPeriodSheet from './gtm-period-sheet.vue';

interface Props {
  period: IPeriodValue; // 时间周期
  periodTitle?: string; // 周期名称（时间周期 / 抓取时间）
  filterCount?: number; // 已生效的筛选项数量
  customText?: string; // 自定义周期文案：传入后点击周期仅触发 period-click，由页面自行弹出选择面板（如重点产品表现的周 / 月）
}

const props = withDefaults(defineProps<Props>(), { periodTitle: '时间周期', filterCount: 0, customText: '' });
const emit = defineEmits<{
  (e: 'update:period', value: IPeriodValue): void;
  (e: 'filter'): void;
  (e: 'period-click'): void;
}>();

// 周期弹窗
const periodVisible = ref(false);
// 周期文案（自定义区间较长，压缩为 MM/DD）
const periodText = computed(() => getPeriodLabel(props.period).replace(/\d{4}年(\d{2})月(\d{2})日/g, '$1/$2'));
// 展示文案：自定义周期优先
const displayText = computed(() => props.customText || periodText.value);
/**
 * 点击周期：自定义周期交给页面处理，否则打开内置时间周期弹窗
 */
function handlePeriodClick(): void {
  if (props.customText) {
    emit('period-click');
    return;
  }
  periodVisible.value = true;
}
</script>

<style module lang="less">
// 二级筛选条（Figma Frame 427318885：两端对齐，白色胶囊 radius 14 / 高 28 / 字号 12 加粗）
.bar {
  display: flex;
  flex-shrink: 0;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  padding: 12px 16px 8px;
}

.period,
.filter {
  display: flex;
  align-items: center;
  gap: 4px;
  height: 28px;
  padding: 0 12px;
  font-size: @gtm-font-12;
  font-weight: 500;
  line-height: 18px;
  color: @gtm-text-1;
  background: @gtm-white;
  border: none;
  border-radius: 14px;
}

.period {
  min-width: 0;
}

.filter {
  flex-shrink: 0;
}

// 周期值：选中态主色（始终选中，不再展示“时间周期”标签）
.periodValue {
  .text-ellipsis();
  color: @gtm-primary;
  font-weight: 500;
  text-align: left;
}

// 筛选选中态：仅文字与图标变主色，底色保持白色（与时间周期一致）
.filterActive {
  color: @gtm-primary;
}
</style>
