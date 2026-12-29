<template>
  <div class="filter-display">
    <span v-for="(tag, idx) in displayTags" :key="idx" class="filter-tag">
      <span class="filter-label">{{ tag.label }}</span>
      <template v-if="tag.value">
        <span class="filter-slash">/</span>
        <span class="filter-value">{{ tag.value }}</span>
      </template>
    </span>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue';

interface FilterItem {
  alias: string;
  role: string;
  type?: string;
  values?: string[];
}

interface Props {
  filters: FilterItem[];
}

const props = withDefaults(defineProps<Props>(), {
  filters: () => [],
});

// 仅提取维度筛选（排除指标），格式化为展示标签
const displayTags = computed(() => {
  if (!props.filters || !Array.isArray(props.filters)) return [];

  const result: { label: string; value: string }[] = [];

  props.filters.forEach((filter) => {
    if (filter.role === 'dimension' && filter.values && Array.isArray(filter.values) && filter.values.length > 0) {
      if (filter.type === 'date') {
        const dateValue =
          filter.values.length > 1
            ? `${filter.values[0]} — ${filter.values[filter.values.length - 1]}`
            : `${filter.values[0]}`;
        result.push({ label: '时间', value: dateValue });
      } else {
        result.push({ label: filter.alias || '', value: filter.values.join('、') });
      }
    }
  });

  return result;
});
</script>

<style scoped lang="less">
.filter-display {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 16px;
  align-items: baseline;
}

.filter-tag {
  display: inline-flex;
  align-items: baseline;
  font-size: 14px;
  line-height: 1.5;
}

.filter-label {
  color: @text-color-secondary;
}

.filter-slash {
  margin: 0 4px;
  color: @text-color-secondary;
}

.filter-value {
  color: @text-color-regular;
}
</style>
