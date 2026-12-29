<template>
  <div :class="$style.wrap">
    <n-select
      :value="modelValue.type"
      :options="PERIOD_OPTIONS"
      :consistent-menu-width="false"
      :disabled="disabled"
      :class="$style.select"
      :aria-label="placeholder"
      @update:value="handleTypeChange"
    />
    <n-date-picker
      v-if="modelValue.type === 'custom'"
      type="daterange"
      :value="modelValue.range"
      :is-date-disabled="isDateDisabled"
      :disabled="disabled"
      :status="rangeMissing ? 'error' : undefined"
      :class="$style.picker"
      clearable
      @update:value="handleRangeChange"
    />
  </div>
</template>

<script setup lang="ts">
/*
 * @Description: 时间周期选择：今日 / 昨日 / 近7天 / 近30天 / 自定义（闭区间，最长 366 天）
 */
import { computed } from 'vue';
import dayjs from 'dayjs';
import { NDatePicker, NSelect, useMessage } from 'naive-ui';
import { isCustomRangeMissing } from '@chatbi/shared/utils/gtm-filter';
import { MAX_CUSTOM_RANGE_DAYS, PERIOD_OPTIONS } from '@chatbi/shared/constants/gtm';
import type { IPeriodValue, PeriodType } from '@chatbi/shared/types/gtm';

interface Props {
  modelValue: IPeriodValue; // 时间周期
  placeholder?: string; // 无障碍名称
  disabled?: boolean; // 是否禁用
}

const props = withDefaults(defineProps<Props>(), { placeholder: '时间周期', disabled: false });
const emit = defineEmits<{
  (e: 'update:modelValue', value: IPeriodValue): void;
}>();

const message = useMessage();
// 自定义且未选日期范围：日期框标红提示必填（禁用时不提示）
const rangeMissing = computed(() => !props.disabled && isCustomRangeMissing(props.modelValue));

/**
 * 切换周期类型
 * @param {PeriodType} type 周期类型
 */
function handleTypeChange(type: PeriodType): void {
  emit('update:modelValue', { type, range: type === 'custom' ? props.modelValue.range : null });
}

/**
 * 自定义区间变更，校验最长跨度
 * @param {[number, number] | null} range 区间
 */
function handleRangeChange(range: [number, number] | null): void {
  if (range && dayjs(range[1]).diff(dayjs(range[0]), 'day') + 1 > MAX_CUSTOM_RANGE_DAYS) {
    message.warning(`自定义时间最长跨度为 ${MAX_CUSTOM_RANGE_DAYS} 天`);
    return;
  }
  emit('update:modelValue', { type: 'custom', range });
}

/**
 * 禁用未来日期
 * @param {number} ts 时间戳
 * @returns {boolean} 是否禁用
 */
function isDateDisabled(ts: number): boolean {
  return ts > dayjs().endOf('day').valueOf();
}
</script>

<style module lang="less">
.wrap {
  display: flex;
  gap: 8px;
}

.select {
  width: 120px;
}

.picker {
  width: 260px;
}
</style>
