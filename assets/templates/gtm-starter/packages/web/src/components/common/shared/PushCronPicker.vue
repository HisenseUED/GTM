<template>
  <div class="push-cron-picker">
    <a-select
      v-model:value="selectedDay"
      :options="dayOptions"
      :placeholder="dayPlaceholder"
      style="width: 120px"
      :disabled="disabled"
      allow-clear
    />
    <ConfigProvider :prefix-cls="ANT_PREFIX" :locale="zhCN">
      <a-time-picker
        v-model:value="selectedTime"
        format="HH:mm"
        :disabledHours="getDisabledHours"
        :disabledMinutes="() => []"
        :placeholder="t('common.placeholder.select')"
        style="width: 120px; margin-left: 8px"
        :disabled="disabled"
        allow-clear
      />
    </ConfigProvider>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import dayjs, { Dayjs } from 'dayjs';
import { ConfigProvider } from '@jhkfe/ant-design-vue';
import zhCN from '@jhkfe/ant-design-vue/es/locale/zh_CN';
import { ANT_PREFIX } from '@chatbi/shared/constants/config';
import { t } from '@chatbi/shared/locales';

const props = defineProps<{
  value?: string;
  type: 'week' | 'month';
  disabled?: boolean;
  disabledHours?: () => number[];
}>();

const emit = defineEmits(['update:value']);

// 选中的周几/日期
const selectedDay = ref<number | undefined>(undefined);
// 选中的时间（无默认值，需要用户手动选择）
const selectedTime = ref<Dayjs | undefined>(undefined);

// 周几选项 (0-6 对应周日到周六, cron标准)
const weekOptions = computed(() => [
  { label: t('common.calendar.sunday'), value: 0 },
  { label: t('common.calendar.monday'), value: 1 },
  { label: t('common.calendar.tuesday'), value: 2 },
  { label: t('common.calendar.wednesday'), value: 3 },
  { label: t('common.calendar.thursday'), value: 4 },
  { label: t('common.calendar.friday'), value: 5 },
  { label: t('common.calendar.saturday'), value: 6 },
]);

// 日期选项 (1-31)
const monthOptions = computed(() =>
  Array.from({ length: 31 }, (_, i) => ({
    label: `${i + 1}${t('common.day')}`,
    value: i + 1,
  })),
);

// 根据 type 返回不同选项
const dayOptions = computed(() => (props.type === 'week' ? weekOptions.value : monthOptions.value));

// 占位符
const dayPlaceholder = computed(() => (props.type === 'week' ? t('form.selectWeek') : t('form.selectDay')));

// 禁用小时数（默认禁用 0-7 点）
const getDisabledHours = () => {
  if (props.disabledHours) {
    return props.disabledHours();
  }
  return [0, 1, 2, 3, 4, 5, 6, 7];
};
// 解析时间部分
const parseTime = (minute: string, hour: string) => {
  const hourNum = parseInt(hour, 10);
  const minuteNum = parseInt(minute, 10);
  if (!isNaN(hourNum) && !isNaN(minuteNum)) {
    selectedTime.value = dayjs().hour(hourNum).minute(minuteNum);
  }
};

// 解析周几/日期部分
const parseDayOrWeek = (day: string, week: string) => {
  if (props.type === 'week') {
    const weekNum = parseInt(week, 10);
    if (!isNaN(weekNum)) {
      selectedDay.value = weekNum;
    }
  } else {
    const dayNum = parseInt(day, 10);
    if (!isNaN(dayNum)) {
      selectedDay.value = dayNum;
    }
  }
};

// 解析 cron 表达式
const parseCronValue = (cronValue: string) => {
  const parts = cronValue.split(' ');
  if (parts.length < 6) {
    return;
  }
  parseTime(parts[1], parts[2]);
  parseDayOrWeek(parts[3], parts[5]);
};

// 解析 value (cron 格式: 秒 分 时 日 月 周) - 仅初始化时执行
watch(
  () => props.value,
  (newValue, oldValue) => {
    // 只在初始化时解析（oldValue 为 undefined）
    // 外部清空时不重置内部状态，保持用户已输入的值
    if (oldValue === undefined && newValue) {
      parseCronValue(newValue);
    }
  },
  { immediate: true },
);

// 组装输出值 (cron 格式: 秒 分 时 日 月 周)
// 两个值都有值时传出 cron，任一为空时传出 undefined
watch([selectedDay, selectedTime], ([day, time]) => {
  if (day !== undefined && time) {
    const minute = time.minute();
    const hour = time.hour();

    let cronExpression = '';
    if (props.type === 'week') {
      // 周模式: 秒 分 时 ? * 周
      cronExpression = `0 ${minute} ${hour} ? * ${day}`;
    } else {
      // 月模式: 秒 分 时 日 * ?
      cronExpression = `0 ${minute} ${hour} ${day} * ?`;
    }
    emit('update:value', cronExpression);
  } else {
    // 任一为空时传出 undefined，触发必填校验
    emit('update:value', undefined);
  }
});

// 暴露验证方法
const validate = () => {
  if (selectedDay.value !== undefined && selectedTime.value) {
    return { valid: true };
  }
  return {
    valid: false,
    message: props.type === 'week' ? t('form.weekInfoIncomplete') : t('form.monthInfoIncomplete'),
  };
};

defineExpose({
  validate,
});
</script>

<style lang="less" scoped>
.push-cron-picker {
  display: flex;
  align-items: center;
}
</style>

<style lang="less">
.push-cron-picker {
  .@{ant-prefix}-select:not(.@{ant-prefix}-select-customize-input) .@{ant-prefix}-select-selector {
    border-radius: @radius-m;
  }
}
</style>
