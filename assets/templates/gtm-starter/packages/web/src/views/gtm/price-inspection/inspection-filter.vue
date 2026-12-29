<template>
  <!-- PRD V1.1：品类（单选）、渠道（多选）、品类细分（多选）、预警等级（多选）、活动期间（含新建）、抓取时间、
       处理状态（单选）、店铺（单选）、型号（多选 + 搜索）、颜色（多选，仅冰箱） -->
  <gtm-filter-bar :loading="loading" :period="hasActivity ? null : modelValue.period" @reset="emit('reset')" @query="emit('query')">
    <n-select
      :value="modelValue.category"
      :options="categoryOptions"
      :class="$style.field"
      aria-label="品类"
      @update:value="handleCategoryChange"
    />
    <gtm-multi-select
      :model-value="modelValue.channels"
      :options="channelMultiOptions"
      all-label="全渠道"
      aria-label="渠道"
      :class="$style.field"
      @update:model-value="update({ channels: $event })"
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
      :model-value="modelValue.warnLevels"
      :options="warnLevelOptions"
      all-label="全部预警等级"
      aria-label="预警等级"
      :class="$style.field"
      @update:model-value="handleWarnLevelsChange"
    />
    <!-- 活动期间：下拉底部「添加」打开新建活动弹窗（Figma） -->
    <n-select
      v-model:show="activityMenuShow"
      :value="modelValue.activityId"
      :options="activityOptions"
      :menu-props="{ class: $style.activityMenu }"
      :class="$style.field"
      aria-label="活动期间"
      @update:value="handleActivityChange"
    >
      <template #action>
        <n-button text block type="primary" :class="$style.addBtn" @click="handleCreateActivity">
          <template #icon>
            <n-icon><add /></n-icon>
          </template>
          添加
        </n-button>
      </template>
    </n-select>
    <gtm-period-select
      :model-value="modelValue.period"
      :disabled="hasActivity"
      placeholder="抓取时间"
      @update:model-value="update({ period: $event })"
    />
    <n-select
      :value="modelValue.processStatus"
      :options="INSPECTION_PROCESS_STATUS_OPTIONS"
      :class="$style.field"
      aria-label="处理状态"
      @update:value="update({ processStatus: $event })"
    />
    <n-select
      :value="modelValue.shopName === ALL_VALUE ? null : modelValue.shopName"
      :options="shopSelectOptions"
      :loading="shopLoading"
      filterable
      remote
      placeholder="店铺名称筛选"
      :class="$style.field"
      aria-label="店铺名称筛选"
      @search="emit('search-shop', $event)"
      @update:value="update({ shopName: $event || ALL_VALUE })"
    />
    <gtm-multi-select
      :model-value="modelValue.models"
      :options="modelOptions"
      placeholder="型号筛选"
      aria-label="型号筛选"
      searchable
      remote
      search-placeholder="搜索型号"
      :loading="modelLoading"
      :class="$style.field"
      @search="emit('search-model', $event)"
      @update:model-value="update({ models: $event })"
    />
    <!-- 颜色筛选：仅冰箱品类展示，位于最后一栏（冰箱检测价格在颜色间价差较大，需颜色 + 型号联合筛选） -->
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
  </gtm-filter-bar>
</template>

<script setup lang="ts">
/*
 * @Description: 我品价格巡检筛选区：品类 / 渠道 / 品类细分 / 预警等级 / 活动期间（下拉内新建）/ 抓取时间 / 处理状态 / 店铺 / 型号 / 颜色
 */
import { computed, ref } from 'vue';
import { NButton, NIcon, NSelect } from 'naive-ui';
import { Add } from '@vicons/carbon';
import {
  ALL_VALUE,
  INSPECTION_PROCESS_STATUS_OPTIONS,
  WARN_LEVEL_OPTIONS,
} from '@chatbi/shared/constants/gtm';
import {
  createDefaultPeriod,
  getCategoryOptions,
  getSubCategoryOptions,
  isColorFilterVisible,
} from '@chatbi/shared/utils/gtm-filter';
import type { IActivity, ICategoryNode, IInspectionFilter, IOption, WarnLevel } from '@chatbi/shared/types/gtm';
import GtmFilterBar from '@/components/gtm/gtm-filter-bar.vue';
import GtmMultiSelect from '@/components/gtm/gtm-multi-select.vue';
import GtmPeriodSelect from '@/components/gtm/gtm-period-select.vue';

interface Props {
  modelValue: IInspectionFilter; // 筛选条件
  activities: IActivity[]; // 活动列表
  channelOptions: IOption[]; // 渠道选项（来自后端）
  categoryTree: ICategoryNode[]; // 品类树（品类 → 品类中类，来自后端）
  colorOptions: string[]; // 颜色选项（仅冰箱品类，来自接口）
  modelOptions: IOption[]; // 型号选项（远程搜索）
  shopOptions: IOption[]; // 店铺选项（远程搜索）
  modelLoading: boolean; // 型号搜索中
  shopLoading: boolean; // 店铺搜索中
  loading: boolean; // 查询中
}

const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'update:modelValue', value: IInspectionFilter): void;
  (e: 'reset'): void;
  (e: 'query'): void;
  (e: 'create-activity'): void;
  (e: 'search-model', keyword: string): void;
  (e: 'search-shop', keyword: string): void;
}>();

// 活动期间下拉是否展开（点击「添加」时收起）
const activityMenuShow = ref(false);
// 品类选项
const categoryOptions = computed(() => getCategoryOptions('全部品类', props.categoryTree));
// 品类细分（品类中类）选项
const subCategoryOptions = computed(() =>
  getSubCategoryOptions(props.modelValue.category, '全部品类细分', props.categoryTree).slice(1),
);
// 渠道 / 预警等级（多选，去掉「全部」项，由多选组件统一提供）
const channelMultiOptions = computed(() => props.channelOptions.filter((item) => item.value !== ALL_VALUE));
const warnLevelOptions = WARN_LEVEL_OPTIONS.filter((item) => item.value !== ALL_VALUE);
// 颜色选项
const colorSelectOptions = computed(() => props.colorOptions.map((name) => ({ label: name, value: name })));
// 店铺选项（单选，首项为「全部」）
const shopSelectOptions = computed(() => [{ label: '全部店铺', value: ALL_VALUE }, ...props.shopOptions]);
// 颜色筛选仅冰箱品类展示
const showColor = computed(() => isColorFilterVisible(props.modelValue.category));
// 是否已选择活动期间（选择后后端忽略抓取时间）
const hasActivity = computed(() => props.modelValue.activityId !== ALL_VALUE);
// 活动选项
const activityOptions = computed(() => [
  { label: '全部活动期间', value: ALL_VALUE },
  ...props.activities.map((item) => ({ label: item.name, value: item.id })),
]);

/**
 * 切换品类：清空不兼容的细分、店铺、型号与颜色
 * @param {string} category 品类
 */
function handleCategoryChange(category: string): void {
  update({ category, subCategories: [], shopName: ALL_VALUE, models: [], colors: [] });
}

/**
 * 预警等级变更（多选组件给出字符串数组，这里收窄为预警等级枚举）
 * @param {string[]} levels 预警等级
 */
function handleWarnLevelsChange(levels: string[]): void {
  update({ warnLevels: levels.filter((level): level is WarnLevel => warnLevelOptions.some((item) => item.value === level)) });
}

/**
 * 活动期间变更：选择活动后抓取时间不再生效；取消选择后恢复为今日
 * @param {string} activityId 活动 ID
 */
function handleActivityChange(activityId: string): void {
  update(activityId === ALL_VALUE ? { activityId, period: createDefaultPeriod() } : { activityId });
}

/**
 * 下拉底部「添加」：收起下拉并打开新建活动弹窗
 */
function handleCreateActivity(): void {
  activityMenuShow.value = false;
  emit('create-activity');
}

/**
 * 局部更新筛选条件
 * @param {Partial<IInspectionFilter>} patch 变更字段
 */
function update(patch: Partial<IInspectionFilter>): void {
  emit('update:modelValue', { ...props.modelValue, ...patch });
}
</script>

<style module lang="less">
.field {
  width: 150px;
}

// 活动期间下拉底部「添加」区（Figma Extended menu）：高 40 = 上下内边距 4 + 按钮 32，顶部 1px 分隔线
.activityMenu :global(.n-base-select-menu__action) {
  padding: 4px 12px;
}

.addBtn {
  height: 32px;
}
</style>
