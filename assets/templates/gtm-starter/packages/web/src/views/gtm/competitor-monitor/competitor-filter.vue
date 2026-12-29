<template>
  <!-- PRD V1.1：品类（单选）、我品品类细分 / 我品型号 / 竞对品牌 / 竞品型号（多选）、颜色（多选，仅冰箱）、
       价差范围（单选）、时间；已去掉渠道筛选 -->
  <gtm-filter-bar :loading="loading" :period="modelValue.period" @reset="emit('reset')" @query="emit('query')">
    <n-select
      :value="modelValue.category"
      :options="categoryOptions"
      :disabled="!canSwitchCategory"
      :class="$style.field"
      aria-label="我品品类"
      @update:value="handleCategoryChange"
    />
    <gtm-multi-select
      :model-value="modelValue.subCategories"
      :options="subCategoryOptions"
      all-label="我品全部细分品类"
      aria-label="我品细分品类"
      :class="$style.field"
      @update:model-value="update({ subCategories: $event })"
    />
    <gtm-multi-select
      :model-value="modelValue.ownModels"
      :options="ownModelOptions"
      placeholder="我品型号"
      aria-label="我品型号"
      searchable
      remote
      search-placeholder="搜索我品型号"
      :loading="ownModelLoading"
      :class="$style.field"
      @search="emit('search-own', $event)"
      @update:model-value="update({ ownModels: $event })"
    />
    <!-- 颜色筛选仅冰箱品类展示，位于「我品型号」与「竞对品牌」之间 -->
    <gtm-multi-select
      v-if="showColor"
      :model-value="modelValue.colors"
      :options="colorSelectOptions"
      placeholder="颜色筛选"
      aria-label="颜色筛选"
      searchable
      search-placeholder="搜索颜色（如：云砚）"
      :class="$style.field"
      @update:model-value="update({ colors: $event })"
    />
    <gtm-multi-select
      :model-value="modelValue.competitorBrands"
      :options="brandMultiOptions"
      all-label="全部竞对品牌"
      aria-label="竞对品牌"
      :class="$style.field"
      @update:model-value="update({ competitorBrands: $event })"
    />
    <gtm-multi-select
      :model-value="modelValue.competitorModels"
      :options="competitorModelOptions"
      placeholder="竞品型号（最多5个）"
      aria-label="竞品型号"
      searchable
      remote
      search-placeholder="搜索竞品型号"
      :loading="competitorModelLoading"
      :max="MAX_COMPETITOR_MODELS"
      :class="$style.wide"
      @search="emit('search-competitor', $event)"
      @update:model-value="update({ competitorModels: $event })"
    />
    <n-select
      :value="modelValue.priceGap"
      :options="PRICE_GAP_OPTIONS"
      :class="$style.field"
      aria-label="价差范围"
      @update:value="update({ priceGap: $event })"
    />
    <gtm-period-select
      :model-value="modelValue.period"
      placeholder="时间"
      @update:model-value="update({ period: $event })"
    />
  </gtm-filter-bar>
</template>

<script setup lang="ts">
/*
 * @Description: 竞品价格监控筛选区：我品品类（单选）、我品细分 / 我品型号 / 竞对品牌 / 竞品型号（多选，竞品型号≤5）、
 *   冰箱颜色（多选）、价差范围（单选）、时间
 */
import { computed } from 'vue';
import { NSelect } from 'naive-ui';
import { ALL_VALUE, MAX_COMPETITOR_MODELS, PRICE_GAP_OPTIONS } from '@chatbi/shared/constants/gtm';
import { useGtmStore } from '@chatbi/shared/store/modules/gtm';
import { getCategoryOptions, getSubCategoryOptions, isColorFilterVisible } from '@chatbi/shared/utils/gtm-filter';
import type { ICompetitorFilter, IOption } from '@chatbi/shared/types/gtm';
import GtmFilterBar from '@/components/gtm/gtm-filter-bar.vue';
import GtmMultiSelect from '@/components/gtm/gtm-multi-select.vue';
import GtmPeriodSelect from '@/components/gtm/gtm-period-select.vue';
interface Props {
  modelValue: ICompetitorFilter; // 筛选条件
  brandOptions: IOption[]; // 竞对品牌选项（含「全部竞对品牌」）
  colorOptions: string[]; // 颜色选项（仅冰箱品类，来自接口）
  ownModelOptions: IOption[]; // 我品型号选项
  competitorModelOptions: IOption[]; // 竞品型号选项
  ownModelLoading: boolean; // 我品型号搜索中
  competitorModelLoading: boolean; // 竞品型号搜索中
  loading: boolean; // 查询中
  canSwitchCategory: boolean; // 是否可跨品类
}
const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'update:modelValue', value: ICompetitorFilter): void;
  (e: 'reset'): void;
  (e: 'query'): void;
  (e: 'search-own', keyword: string): void;
  (e: 'search-competitor', keyword: string): void;
}>();
const gtmStore = useGtmStore();
// 品类选项（来自后端 master-data/categories）
const categoryOptions = computed(() => getCategoryOptions('我品全部品类', gtmStore.categoryTree));
// 品类细分选项（多选，去掉「全部」项）
const subCategoryOptions = computed(() =>
  getSubCategoryOptions(props.modelValue.category, '我品全部细分品类', gtmStore.categoryTree).slice(1),
);
// 竞对品牌（多选，去掉「全部」项）
const brandMultiOptions = computed(() => props.brandOptions.filter((item) => item.value !== ALL_VALUE));
// 颜色选项
const colorSelectOptions = computed(() => props.colorOptions.map((name) => ({ label: name, value: name })));
// 颜色筛选仅冰箱品类展示
const showColor = computed(() => isColorFilterVisible(props.modelValue.category));
/**
 * 局部更新筛选条件
 * @param {Partial<ICompetitorFilter>} patch 变更字段
 */
function update(patch: Partial<ICompetitorFilter>): void {
  emit('update:modelValue', { ...props.modelValue, ...patch });
}
/**
 * 切换品类：清空不兼容的细分、型号、品牌与颜色
 * @param {string} category 品类
 */
function handleCategoryChange(category: string): void {
  update({ category, subCategories: [], ownModels: [], competitorBrands: [], competitorModels: [], colors: [] });
}
</script>

<style module lang="less">
.field {
  width: 150px;
}

.wide {
  width: 240px;
}
</style>
