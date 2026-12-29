<template>
  <!-- PRD V1.1：品类（单选，可全选）、渠道（多选）、核心分类（多选）、时间（周 / 月） -->
  <gtm-filter-bar :loading="loading" @reset="emit('reset')" @query="emit('query')">
    <!-- 周 / 月切换（最左侧）：胶囊分段按钮，选中白底 + text-1 -->
    <div :class="$style.segmented" role="radiogroup" aria-label="周期粒度">
      <button
        v-for="item in MODE_OPTIONS"
        :key="item.value"
        type="button"
        role="radio"
        :aria-checked="modelValue.periodMode === item.value"
        :class="[$style.segItem, modelValue.periodMode === item.value && $style.segActive]"
        @click="handleModeChange(item.value)"
      >
        {{ item.label }}
      </button>
    </div>
    <n-select
      :value="modelValue.category"
      :options="categoryOptions"
      :class="$style.field"
      aria-label="品类"
      @update:value="update({ category: $event, coreTypes: [] })"
    />
    <gtm-multi-select
      :model-value="modelValue.channels"
      :options="channelOptions"
      all-label="全渠道"
      aria-label="渠道"
      :class="$style.field"
      @update:model-value="update({ channels: $event })"
    />
    <gtm-multi-select
      :model-value="modelValue.coreTypes"
      :options="coreTypeOptions"
      all-label="全分类"
      aria-label="核心分类"
      :class="$style.field"
      @update:model-value="update({ coreTypes: $event })"
    />
    <!-- 时间周期选择（默认最近一个完整自然周），粒度切换在最左侧 -->
    <div :class="$style.period">
      <n-select
        :value="modelValue.period"
        :options="periodOptions"
        :consistent-menu-width="false"
        :class="$style.periodField"
        aria-label="时间周期"
        @update:value="update({ period: $event })"
      />
    </div>
    <!-- 管理重点产品：按钮上展示已选数量 -->
    <n-button type="primary" ghost @click="emit('manage')">
      <template #icon>
        <icon-plus :size="14" />
      </template>
      管理重点产品（{{ modelCount }}）
    </n-button>
  </gtm-filter-bar>
</template>
<script setup lang="ts">
/*
 * @Description: 重点产品表现筛选区：品类（单选）、渠道（多选）、核心分类（多选）、时间周期（周 / 月）、管理重点产品、重置 / 查询
 */
import { computed } from 'vue';
import { NButton, NSelect } from 'naive-ui';
import { IconPlus } from '@arco-design/web-vue/es/icon';
import { KEY_MODEL_CHANNELS, KEY_MODEL_CORE_TYPES, getKeyModelPeriodOptions } from '@chatbi/shared/api/gtm';
import { getCategoryOptions } from '@chatbi/shared/utils/gtm-filter';
import type { IKeyModelFilter, KeyModelPeriodMode } from '@chatbi/shared/types/gtm-pages';
import GtmFilterBar from '@/components/gtm/gtm-filter-bar.vue';
import GtmMultiSelect from '@/components/gtm/gtm-multi-select.vue';
interface Props {
  modelValue: IKeyModelFilter; // 筛选条件
  modelCount: number; // 已选重点产品数
  loading: boolean; // 查询中
}
const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'update:modelValue', value: IKeyModelFilter): void;
  (e: 'reset'): void;
  (e: 'query'): void;
  (e: 'manage'): void;
}>();
const MODE_OPTIONS: { label: string; value: KeyModelPeriodMode }[] = [
  { label: '周', value: 'week' },
  { label: '月', value: 'month' },
];
// 品类选项（PRD 全局规则：电视、冰箱、空调、洗衣机、厨卫）
const categoryOptions = getCategoryOptions('全部品类');
const channelOptions = KEY_MODEL_CHANNELS.map((item) => ({ label: item, value: item }));
const coreTypeOptions = KEY_MODEL_CORE_TYPES.map((item) => ({ label: item, value: item }));
// 周期选项随粒度联动
const periodOptions = computed(() =>
  getKeyModelPeriodOptions(props.modelValue.periodMode).map((item) => ({ label: item.label, value: item.value })),
);
/**
 * 局部更新筛选
 * @param {Partial<IKeyModelFilter>} patch 变更
 */
function update(patch: Partial<IKeyModelFilter>): void {
  emit('update:modelValue', { ...props.modelValue, ...patch });
}
/**
 * 切换周 / 月：周期重置为该粒度下最近一个周期
 * @param {KeyModelPeriodMode} mode 粒度
 */
function handleModeChange(mode: KeyModelPeriodMode): void {
  update({ periodMode: mode, period: getKeyModelPeriodOptions(mode)[0].value });
}
</script>
<style module lang="less">
.field {
  width: 150px;
}
.period {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.periodField {
  width: 210px;
}
.segmented {
  display: inline-flex;
  flex-shrink: 0;
  padding: 2px;
  background: @gtm-fill-2;
  border-radius: 4px;
}
.segItem {
  min-width: 48px;
  height: 28px;
  padding: 0 14px;
  font-size: @gtm-font-14;
  line-height: 28px;
  color: @gtm-text-2;
  cursor: pointer;
  background: transparent;
  border: none;
  border-radius: 4px;
  transition:
    background 0.15s,
    color 0.15s;
}
.segActive {
  color: @gtm-text-1;
  background: @gtm-white;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}
</style>
