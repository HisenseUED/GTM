<template>
  <div :class="$style.selectedList">
    <div :class="$style.header">
      <div :class="$style.title">已选指标 ({{ selectedInduces.length }})</div>
      <div v-if="selectedInduces.length > 0" :class="$style.clearButton" @click.stop="handleClearAll">
        <SvgImg name="ico-delete-black" :size="12" /> 清空
      </div>
    </div>
    <div :class="$style.contentWrapper">
      <div :class="$style.indicatorList" v-if="selectedInduces.length > 0">
        <TagItem
          v-for="induce in selectedInduces"
          :key="induce.induceCode"
          :label="induce.induceLabel"
          :value="induce.induceCode"
          :is-active="true"
          @close="handleRemoveInduce(induce.induceCode)"
        />
      </div>
      <div v-else :class="$style.emptyState">
        <NoData :text="$t('common.noData')" :size="67"></NoData>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import TagItem from '../elements/TagItem.vue';

// 定义props
const props = defineProps<{
  selectedInduces: Array<{
    induceCode: string;
    induceLabel: string;
  }>;
}>();

// 定义emit
const emit = defineEmits<{
  (e: 'remove-induce', induceCode: string): void;
  (e: 'clear-all'): void;
}>();

// 处理移除指标
function handleRemoveInduce(induceCode: string) {
  emit('remove-induce', induceCode);
}

// 处理清空所有
function handleClearAll() {
  emit('clear-all');
}
</script>

<style lang="less" module>
.selectedList {
  height: 100%;
  display: flex;
  flex-direction: column;

  .header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;

    .title {
      font-weight: 500;
      font-size: 14px;
      color: #333;
    }

    .clearButton {
      font-size: 12px;
      color: #000000;
      cursor: pointer;
      .flex-auto(row,center,center,4px);
      &:hover {
        color: @hisense-green;
      }
    }
  }
  .contentWrapper {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  .indicatorList {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    &::-webkit-scrollbar {
      display: none;
    }
  }
  .emptyState {
    flex: 1;
    display: flex;
    justify-content: center;
    align-items: center;
  }
}
</style>
