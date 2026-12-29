<template>
  <gtm-sheet :show="show" :title="title" @update:show="emit('update:show', $event)">
    <div :class="$style.body">
      <!-- 快捷选择（Figma button-screen：胶囊，一行 3 个） -->
      <section v-if="quick" :class="$style.section">
        <span :class="$style.label">快捷选择</span>
        <div :class="$style.options">
          <button
            v-for="item in quickOptions"
            :key="item.value"
            type="button"
            :class="[$style.option, draft.type === item.value && $style.optionActive]"
            @click="selectType(item.value)"
          >
            {{ item.label }}
          </button>
        </div>
      </section>

      <!-- 自定义区间（Figma input-time-group：开始 至 结束 + 年月日滚轮） -->
      <section :class="$style.section">
        <span v-if="quick" :class="$style.label">自定义</span>
        <div :class="$style.range">
          <button
            type="button"
            :class="[$style.rangeItem, editing === 0 && $style.rangeActive]"
            @click="selectEndpoint(0)"
          >
            {{ rangeText[0] || '开始时间' }}
          </button>
          <span :class="$style.to">至</span>
          <button
            type="button"
            :class="[$style.rangeItem, editing === 1 && $style.rangeActive]"
            @click="selectEndpoint(1)"
          >
            {{ rangeText[1] || '结束时间' }}
          </button>
        </div>
        <gtm-datetime-wheel :model-value="wheelValue" :min-date="minDate" :max-date="maxDate" @update:model-value="handleWheel" />
      </section>
    </div>
    <template #footer>
      <van-button block @click="handleReset"> 重置 </van-button>
      <van-button block type="primary" @click="handleConfirm"> 确定 </van-button>
    </template>
  </gtm-sheet>
</template>

<script setup lang="ts">
/*
 * @Description: 时间周期底部弹窗（Figma 底部弹窗_时间周期 / 时间范围）：快捷周期 + 自定义区间（闭区间 ≤366 天）
 *   quick 为 false 时仅展示自定义区间（Figma 底部弹窗_时间范围）
 */
import { computed, ref, watch } from 'vue';
import dayjs from 'dayjs';
import { showToast } from 'vant';
import { MAX_CUSTOM_RANGE_DAYS, PERIOD_OPTIONS } from '@chatbi/shared/constants/gtm';
import { createDefaultPeriod } from '@chatbi/shared/utils/gtm-filter';
import type { IPeriodValue, PeriodType } from '@chatbi/shared/types/gtm';
import GtmDatetimeWheel from './gtm-datetime-wheel.vue';
import GtmSheet from './gtm-sheet.vue';

interface Props {
  show: boolean; // 是否显示
  title?: string; // 标题
  modelValue: IPeriodValue; // 当前已提交的周期
  quick?: boolean; // 是否展示快捷选择
  rangeMin?: Date; // 可选最早日期（默认近两年）
  rangeMax?: Date; // 可选最晚日期（默认今日）
}

const props = withDefaults(defineProps<Props>(), { title: '时间周期', quick: true });
const emit = defineEmits<{
  (e: 'update:show', value: boolean): void;
  (e: 'confirm', value: IPeriodValue): void;
}>();

// 可选范围：默认近两年至今日，可由 rangeMin / rangeMax 覆盖
const today = dayjs().startOf('day').toDate();
const minDate = computed(() => props.rangeMin || dayjs().subtract(2, 'year').startOf('year').toDate());
const maxDate = computed(() => props.rangeMax || today);

// 快捷选项（自定义由下方区间承载）
const quickOptions = PERIOD_OPTIONS.filter((item) => item.value !== 'custom');

// 草稿
const draft = ref<IPeriodValue>(createDefaultPeriod());
// 自定义区间草稿 [开始, 结束]
const range = ref<[number | null, number | null]>([null, null]);
// 正在编辑的端点：0 开始 / 1 结束
const editing = ref<0 | 1>(0);
// 滚轮当前值
const wheelValue = ref(today.getTime());

// 区间文案
const rangeText = computed(() => range.value.map((ts) => (ts ? dayjs(ts).format('YYYY-MM-DD') : '')));

watch(
  () => props.show,
  (show) => {
    if (!show) {
      return;
    }
    draft.value = props.quick ? { ...props.modelValue } : { type: 'custom', range: null };
    range.value = props.modelValue.range ? [...props.modelValue.range] : [null, null];
    editing.value = 0;
    wheelValue.value = range.value[0] || today.getTime();
  },
);

/**
 * 切换快捷周期：清空自定义区间
 * @param {PeriodType} type 周期类型
 */
function selectType(type: PeriodType): void {
  draft.value = { type, range: null };
  range.value = [null, null];
}

/**
 * 切换编辑端点：已有值则滚轮定位到该值，无值则以当前滚轮值作为该端点
 * @param {0 | 1} index 端点：0 开始 / 1 结束
 */
function selectEndpoint(index: 0 | 1): void {
  editing.value = index;
  const current = range.value[index];
  if (current) {
    wheelValue.value = current;
    return;
  }
  handleWheel(wheelValue.value);
}

/**
 * 滚轮变更：写入当前端点，周期切换为自定义
 * @param {number} ts 滚轮时间戳
 */
function handleWheel(ts: number): void {
  wheelValue.value = ts;
  const next: [number | null, number | null] = [...range.value];
  next[editing.value] = ts;
  range.value = next;
  draft.value = { type: 'custom', range: null };
}

/**
 * 重置为今日
 */
function handleReset(): void {
  draft.value = props.quick ? createDefaultPeriod() : { type: 'custom', range: null };
  range.value = [null, null];
  editing.value = 0;
  wheelValue.value = today.getTime();
}

/**
 * 确认：校验自定义区间（起止必填、开始≤结束、跨度≤366 天）
 */
function handleConfirm(): void {
  if (draft.value.type === 'custom') {
    const [start, end] = range.value;
    if (!start || !end) {
      showToast('请选择开始和结束时间');
      return;
    }
    if (start > end) {
      showToast('开始时间不能晚于结束时间');
      return;
    }
    if (dayjs(end).diff(dayjs(start), 'day') + 1 > MAX_CUSTOM_RANGE_DAYS) {
      showToast(`自定义时间最长跨度为 ${MAX_CUSTOM_RANGE_DAYS} 天`);
      return;
    }
    emit('confirm', { type: 'custom', range: [start, end] });
  } else {
    emit('confirm', { type: draft.value.type, range: null });
  }
  emit('update:show', false);
}
</script>

<style module lang="less">
.body {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.label {
  font-size: @gtm-font-14;
  line-height: 20px;
  color: @gtm-text-1;
}

.options {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.option {
  height: 32px;
  padding: 0 12px;
  font-size: @gtm-font-12;
  color: @gtm-text-1;
  background: @gtm-fill-2;
  border: 0.5px solid transparent;
  border-radius: 16px;
}

.optionActive {
  font-weight: 500;
  color: @gtm-primary;
  background: @gtm-primary-1;
  border-color: @gtm-primary;
}

.range {
  display: flex;
  align-items: center;
  gap: 8px;
}

.rangeItem {
  flex: 1;
  height: 32px;
  padding: 0 10px;
  font-size: @gtm-font-12;
  color: @gtm-text-3;
  background: @gtm-fill-2;
  border: 0.5px solid transparent;
  border-radius: 16px;
}

.rangeActive {
  font-weight: 500;
  color: @gtm-primary;
  background: @gtm-primary-1;
  border-color: @gtm-primary;
}

.to {
  font-size: @gtm-font-12;
  color: @gtm-text-1;
}
</style>
