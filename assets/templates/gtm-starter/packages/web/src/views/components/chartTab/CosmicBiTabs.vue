<template>
  <div class="cosmic-bi-tabs">
    <div class="icon-tabs">
      <ChartTypeSelector
        :type="type"
        :has-rows="hasRows"
        :chart-show-flag="chartShowFlag"
        :pie-show-flag="pieShowFlag"
        :dimensions-length="dimensionsLength"
        :rows-length="rowsLength"
        :show-guide="internalStore.getIsFirstLogin && internalStore.getCurrentStep === 2"
        @type-change="handleTypeChange"
      />
      <div v-if="showDownload" class="download-btn" @click="emit('download-click')">
        <SvgImg name="ico-download" :size="16" />
      </div>
      <div class="cus-divider"></div>
      <button v-if="showSql && hasSql" class="icon-button" @click="handleSQLClick">SQL</button>
      <button v-if="showAnalyse" class="icon-button" @click="handleAnalyseClick">归因</button>
      <Dropdown
        @option-click="handleOptionClick"
        :options="moreOptions"
        :disabled="moreOptionsDisabled"
        :delete-option-color="deleteOptionColor || ''"
      >
      </Dropdown>
    </div>
  </div>
</template>

<script setup lang="ts">
import ChartTypeSelector from './ChartTypeSelector.vue';
import Dropdown from '@/components/common/Dropdown/index.vue';
import { useInternalStore } from '@chatbi/shared/store';

const internalStore = useInternalStore();

defineProps<{
  type: string;
  hasRows: boolean;
  hasSql: boolean;
  showSql: boolean;
  showAnalyse: boolean;
  showDownload?: boolean;
  moreOptions: string[];
  chartShowFlag: boolean;
  pieShowFlag: boolean;
  dimensionsLength: number;
  rowsLength: number;
  moreOptionsDisabled: boolean;
  deleteOptionColor?: string;
}>();

const emit = defineEmits<{
  (e: 'type-change', type: string): void;
  (e: 'sql-click'): void;
  (e: 'analyse-click'): void;
  (e: 'option-click', option: string): void;
  (e: 'download-click'): void;
}>();

const handleTypeChange = (ty: string) => {
  emit('type-change', ty);
};

const handleSQLClick = () => {
  emit('sql-click');
};

const handleAnalyseClick = () => {
  emit('analyse-click');
};

const handleOptionClick = (item: string) => {
  emit('option-click', item);
};
</script>

<style lang="less" scoped>
.cosmic-bi-tabs {
  display: flex;
  position: relative;
}
.icon-tabs {
  display: flex;
  gap: 16px;
  align-items: center;
}

.icon-button {
  height: 24px;
  border-radius: 4px;
  .flex-auto(row, center, center, 0);
  padding: 6px 4px;
  &:hover {
    background-color: @content-background;
  }
  .text-font(12px, @black, normal, 500, center);
}

.download-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 4px;
  cursor: pointer;
  color: @black;
  transition: background-color 0.2s;
  &:hover {
    background-color: @content-background;
  }
}

.cus-divider {
  width: 0;
  height: 14px;
  margin: 0 6px;
  border: 1px solid @common-gray;
}
</style>
