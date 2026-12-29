<template>
  <!-- PRD V1.1：品类（单选）、品类细分（多选）、品牌（多选）、渠道（多选）、上市日期 -->
  <gtm-filter-bar :loading="loading" @reset="emit('reset')" @query="handleQuery">
    <n-select
      :value="modelValue.category"
      :options="categoryOptions"
      :class="$style.field"
      aria-label="品类"
      @update:value="handleCategoryChange"
    />
    <gtm-multi-select
      :model-value="modelValue.subCategories"
      :options="subCategoryOptions"
      all-label="全部品类细分"
      aria-label="品类细分"
      :class="$style.field"
      @update:model-value="update({ subCategories: $event })"
    />
    <gtm-multi-select
      :model-value="modelValue.brands"
      :options="brandOptions"
      all-label="全部品牌"
      aria-label="品牌"
      :class="$style.field"
      @update:model-value="update({ brands: $event })"
    />
    <gtm-multi-select
      :model-value="modelValue.channels"
      :options="channelOptions"
      all-label="全渠道"
      aria-label="渠道"
      :class="$style.field"
      @update:model-value="update({ channels: $event })"
    />
    <!-- 上市日期：今日 / 昨日 / 近7日 / 近30天 / 自定义（自定义展示日期范围） -->
    <n-select
      :value="modelValue.dateRange"
      :options="DATE_OPTIONS"
      :class="$style.field"
      aria-label="上市日期"
      @update:value="update({ dateRange: $event })"
    />
    <n-date-picker
      v-if="modelValue.dateRange === 'custom'"
      type="daterange"
      :value="modelValue.customRange"
      :is-date-disabled="isDateDisabled"
      :status="rangeMissing ? 'error' : undefined"
      clearable
      :class="$style.picker"
      @update:value="update({ customRange: $event })"
    />
  </gtm-filter-bar>
</template>
<script setup lang="ts">
/*
 * @Description: 竞品上新筛选区：品类、品类细分（多选）、品牌（多选）、渠道（多选）、上市日期（含自定义范围）、重置 / 查询
 */
import { computed } from 'vue';
import dayjs from 'dayjs';
import { NDatePicker, NSelect, useMessage } from 'naive-ui';
import { getLaunchBrandOptions } from '@chatbi/shared/api/gtm';
import { ALL_VALUE, CATEGORY_TREE } from '@chatbi/shared/constants/gtm';
import type { ILaunchFilter, LaunchDateRange } from '@chatbi/shared/types/gtm-pages';
import GtmFilterBar from '@/components/gtm/gtm-filter-bar.vue';
import GtmMultiSelect from '@/components/gtm/gtm-multi-select.vue';
interface Props {
  modelValue: ILaunchFilter; // 筛选条件
  loading: boolean; // 查询中
}
const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'update:modelValue', value: ILaunchFilter): void;
  (e: 'reset'): void;
  (e: 'query'): void;
}>();
const message = useMessage();
const DATE_OPTIONS: { label: string; value: LaunchDateRange }[] = [
  { label: '今日', value: 'today' },
  { label: '昨日', value: 'yesterday' },
  { label: '近7日', value: '7d' },
  { label: '近30天', value: '30d' },
  { label: '自定义', value: 'custom' },
];
const categoryOptions = [
  { label: '全部品类', value: ALL_VALUE },
  ...CATEGORY_TREE.map((item) => ({ label: item.label, value: item.value })),
];
const channelOptions = ['京东', '天猫', '抖音', '拼多多'].map((name) => ({ label: name, value: name }));
// 品类细分：随品类联动
const subCategoryOptions = computed(() => {
  const nodes =
    props.modelValue.category === ALL_VALUE
      ? CATEGORY_TREE
      : CATEGORY_TREE.filter((item) => item.value === props.modelValue.category);
  return nodes.flatMap((item) => item.children).map((name) => ({ label: name, value: name }));
});
// 品牌：随品类联动
const brandOptions = computed(() =>
  getLaunchBrandOptions(props.modelValue.category).map((name) => ({ label: name, value: name })),
);
// 自定义周期：日期范围必填
const rangeMissing = computed(() => props.modelValue.dateRange === 'custom' && !props.modelValue.customRange);
/**
 * 局部更新筛选
 * @param {Partial<ILaunchFilter>} patch 变更
 */
function update(patch: Partial<ILaunchFilter>): void {
  emit('update:modelValue', { ...props.modelValue, ...patch });
}
/**
 * 切换品类：清空不兼容的细分与品牌
 * @param {string} category 品类
 */
function handleCategoryChange(category: string): void {
  update({ category, subCategories: [], brands: [] });
}
/**
 * 自定义范围最长 366 天，且不可选未来日期
 * @param {number} ts 日期时间戳
 * @returns {boolean} 是否禁用
 */
function isDateDisabled(ts: number): boolean {
  return dayjs(ts).isAfter(dayjs(), 'day');
}
/**
 * 查询：自定义周期未选范围时拦截
 */
function handleQuery(): void {
  if (rangeMissing.value) {
    message.warning('请选择自定义日期范围');
    return;
  }
  emit('query');
}
</script>
<style module lang="less">
.field {
  width: 150px;
}
.picker {
  width: 260px;
}
</style>
