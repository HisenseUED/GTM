<template>
  <div role="search" :class="$style.bar">
    <div :class="$style.fields">
      <slot />
    </div>
    <div :class="$style.actions">
      <slot name="extra" />
      <n-button @click="emit('reset')">重置</n-button>
      <n-button type="primary" :loading="loading" @click="handleQuery"> 查询 </n-button>
    </div>
  </div>
</template>

<script setup lang="ts">
/*
 * @Description: 筛选区外壳：筛选项自适应换行 + 重置/查询（点击查询后才更新全页）
 */
import { NButton, useMessage } from 'naive-ui';
import { isCustomRangeMissing } from '@chatbi/shared/utils/gtm-filter';
import type { IPeriodValue } from '@chatbi/shared/types/gtm';
interface Props {
  loading?: boolean; // 查询中
  period?: IPeriodValue | null; // 需校验的时间周期（自定义时日期范围必填；不传或为 null 时不校验）
}
const props = withDefaults(defineProps<Props>(), { loading: false, period: null });
const emit = defineEmits<{
  (e: 'reset'): void;
  (e: 'query'): void;
}>();
const message = useMessage();
/**
 * 查询：自定义周期未选日期范围时提示并拦截
 */
function handleQuery(): void {
  if (props.period && isCustomRangeMissing(props.period)) {
    message.warning('请选择自定义日期范围');
    return;
  }
  emit('query');
}
</script>

<style module lang="less">
.bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}

.fields {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  gap: 12px;
}

.actions {
  display: flex;
  gap: 8px;
}
</style>
