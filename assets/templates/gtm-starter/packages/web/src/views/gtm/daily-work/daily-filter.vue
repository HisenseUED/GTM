<template>
  <!-- PRD V1.1：品类（单选，无跨品类权限时禁用）、品类细分（多选）、渠道（多选）、时间周期 -->
  <gtm-filter-bar :loading="loading" :period="modelValue.period" @reset="emit('reset')" @query="emit('query')">
    <n-select
      :value="modelValue.category"
      :options="categoryOptions"
      :disabled="!canSwitchCategory"
      :class="$style.field"
      aria-label="品类"
      @update:value="update({ category: $event, subCategories: [] })"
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
      :model-value="modelValue.channels"
      :options="gtmStore.channelList"
      all-label="全渠道"
      aria-label="渠道"
      :class="$style.field"
      @update:model-value="update({ channels: $event })"
    />
    <gtm-period-select :model-value="modelValue.period" @update:model-value="update({ period: $event })" />
  </gtm-filter-bar>
</template>

<script setup lang="ts">
/*
 * @Description: 每日重点工作筛选区：品类（单选）/ 品类细分（多选）/ 渠道（多选）/ 时间周期（切换主品类时细分重置为全部）
 */
import { computed } from 'vue';
import { NSelect } from 'naive-ui';
import { useGtmStore } from '@chatbi/shared/store/modules/gtm';
import { getCategoryOptions, getSubCategoryOptions } from '@chatbi/shared/utils/gtm-filter';
import type { IDailyFilter } from '@chatbi/shared/types/gtm';
import GtmFilterBar from '@/components/gtm/gtm-filter-bar.vue';
import GtmMultiSelect from '@/components/gtm/gtm-multi-select.vue';
import GtmPeriodSelect from '@/components/gtm/gtm-period-select.vue';

interface Props {
  modelValue: IDailyFilter; // 筛选条件
  loading: boolean; // 查询中
  canSwitchCategory: boolean; // 是否有跨品类权限
}

const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'update:modelValue', value: IDailyFilter): void;
  (e: 'reset'): void;
  (e: 'query'): void;
}>();

const gtmStore = useGtmStore();

// 品类选项（来自后端 master-data/categories）
const categoryOptions = computed(() => getCategoryOptions('全部品类', gtmStore.categoryTree));
// 品类细分选项
const subCategoryOptions = computed(() =>
  getSubCategoryOptions(props.modelValue.category, '全部品类细分', gtmStore.categoryTree).slice(1),
);

/**
 * 局部更新筛选条件
 * @param {Partial<IDailyFilter>} patch 变更字段
 */
function update(patch: Partial<IDailyFilter>): void {
  emit('update:modelValue', { ...props.modelValue, ...patch });
}
</script>

<style module lang="less">
.field {
  width: 160px;
}
</style>
