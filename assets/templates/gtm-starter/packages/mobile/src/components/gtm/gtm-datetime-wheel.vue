<template>
  <!-- 年月日（时分）滚轮（Figma picker：行高 46、可见 5 行，样式见 mobile-global.less .gtm-wheel） -->
  <van-picker
    class="gtm-wheel"
    :model-value="selected"
    :columns="columns"
    :show-toolbar="false"
    :option-height="46"
    :visible-option-num="5"
    @update:model-value="handleUpdate"
  />
</template>

<script setup lang="ts">
/*
 * @Description: 日期 / 日期时间滚轮：按 precision 展示 年月日 或 年月日时分，自动按大小月修正天数并限制在 min/max 之间
 */
import { computed, ref, watch } from 'vue';
import dayjs from 'dayjs';

interface Props {
  modelValue: number; // 当前时间戳
  precision?: 'date' | 'minute'; // 精度：date 年月日 / minute 年月日时分
  minDate: Date; // 最小可选时间
  maxDate: Date; // 最大可选时间
}

const props = withDefaults(defineProps<Props>(), { precision: 'date' });
const emit = defineEmits<{
  (e: 'update:modelValue', value: number): void;
}>();

// 列后缀：年 月 日 时 分
const UNITS = ['年', '月', '日', '时', '分'];
// 各列下限（年份取 min）
const LOWER = [0, 1, 1, 0, 0];
// 各列上限（天数按月份计算，年份取 max）
const UPPER = [0, 12, 31, 23, 59];

// 列数
const columnCount = computed(() => (props.precision === 'minute' ? 5 : 3));

/**
 * 时间戳拆为 [年, 月, 日, 时, 分]
 * @param {number | Date} value 时间
 * @returns {number[]} 各部分
 */
function toParts(value: number | Date): number[] {
  const date = dayjs(value);
  return [date.year(), date.month() + 1, date.date(), date.hour(), date.minute()];
}

/**
 * 各部分转时间戳（日期精度时时分归零）
 * @param {number[]} parts 各部分
 * @returns {number} 时间戳
 */
function toTimestamp(parts: number[]): number {
  const [year, month, day, hour = 0, minute = 0] = parts;
  return new Date(year, month - 1, day, hour, minute).getTime();
}

/**
 * 修正选中值：天数不超过当月天数，且落在 min/max 之间
 * @param {number[]} parts 各部分
 * @returns {number[]} 修正后的各部分
 */
function normalize(parts: number[]): number[] {
  const next = parts.slice(0, columnCount.value);
  const days = dayjs(new Date(next[0], next[1] - 1, 1)).daysInMonth();
  next[2] = Math.min(next[2], days);
  const ts = toTimestamp(next);
  const minTs = toTimestamp(toParts(props.minDate).slice(0, columnCount.value));
  const maxTs = toTimestamp(toParts(props.maxDate).slice(0, columnCount.value));
  if (ts < minTs) {
    return toParts(minTs).slice(0, columnCount.value);
  }
  if (ts > maxTs) {
    return toParts(maxTs).slice(0, columnCount.value);
  }
  return next;
}

// 当前选中值
const selected = ref<number[]>(normalize(toParts(props.modelValue)));

// 各列选项：前序列与边界一致时，当前列受边界约束
const columns = computed(() => {
  const minParts = toParts(props.minDate);
  const maxParts = toParts(props.maxDate);
  return Array.from({ length: columnCount.value }, (_, index) => {
    const prefix = selected.value.slice(0, index);
    const atMin = prefix.every((value, i) => value === minParts[i]);
    const atMax = prefix.every((value, i) => value === maxParts[i]);
    let lower = index === 0 ? minParts[0] : LOWER[index];
    let upper = index === 0 ? maxParts[0] : UPPER[index];
    if (index === 2) {
      upper = dayjs(new Date(selected.value[0], selected.value[1] - 1, 1)).daysInMonth();
    }
    if (index > 0 && atMin) {
      lower = Math.max(lower, minParts[index]);
    }
    if (index > 0 && atMax) {
      upper = Math.min(upper, maxParts[index]);
    }
    return Array.from({ length: Math.max(upper - lower + 1, 0) }, (__, i) => ({
      text: `${lower + i}${UNITS[index]}`,
      value: lower + i,
    }));
  });
});

watch(
  () => props.modelValue,
  (value) => {
    if (value !== toTimestamp(selected.value)) {
      selected.value = normalize(toParts(value));
    }
  },
);

/**
 * 滚轮变更：修正后回传
 * @param {Array<number | string>} values 滚轮选中值
 */
function handleUpdate(values: Array<number | string>): void {
  selected.value = normalize(values.map(Number));
  emit('update:modelValue', toTimestamp(selected.value));
}
</script>
