<template>
  <div :class="$style['metric-selector']">
    <n-select
      v-model:value="selectedCodes"
      :options="metricOptions"
      :placeholder="placeholder"
      :disabled="disabled"
      filterable
      clearable
      multiple
      :max-tag-count="3"
      @update:value="onMetricChange"
      @update:show="onDropdownToggle"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { NSelect } from 'naive-ui';
import { useTopicStore } from '@chatbi/shared/store';
import { filterListByRangeDisplay } from '@chatbi/shared/composables/useDataResolve';

interface DeInduceItem {
  id: string;
  templateName: string;
  cnSuffix: string;
  dateType: string;
  enSuffix: string;
  deriveMethod: string;
}

interface Props {
  /** 当前选中的派生指标 id 列表，用于外部 v-model 绑定 */
  modelValue?: string[];
  /** 占位文字 */
  placeholder?: string;
  /** 是否禁用 */
  disabled?: boolean;
}

interface Emit {
  (e: 'update:modelValue', value: string[]): void;
  (e: 'metric-change', metrics: DeInduceItem[]): void;
  (e: 'update-answer', metrics: string[]): void;
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: () => [],
  placeholder: '请选择派生指标',
  disabled: false,
});

const emit = defineEmits<Emit>();

const useTopic = useTopicStore();
const selectedCodes = ref<string[]>([...props.modelValue]);

// 监听外部 modelValue 变化，同步到内部
watch(
  () => props.modelValue,
  (val) => {
    selectedCodes.value = [...(val || [])];
  },
);

// 派生指标全集（topicStore.deInduceList），从智能体详情中过滤出可展示的派生指标
const usedAgent = computed(() => useTopic.usedAgent);
const deInduceList = computed(() => {
  return filterListByRangeDisplay(useTopic.topicInfo?.deInduceList, usedAgent.value.derivedMetricDisplay, 'cnSuffix');
});
// 下拉选项：展示 cnSuffix，值为 id
const metricOptions = computed(() => {
  return deInduceList.value.map((item) => ({
    label: item.cnSuffix,
    value: item.id,
  }));
});

// 指标选择变化处理
const onMetricChange = (value: string[]) => {
  emit('update:modelValue', value);

  const metrics = deInduceList.value.filter((item) => value.includes(item.id));
  emit('metric-change', metrics);
};

// 下拉关闭 + 有选中值时触发 update-answer 事件
const onDropdownToggle = (show: boolean) => {
  if (!show && selectedCodes.value.length > 0) {
    const metrics = deInduceList.value
      .filter((item) => selectedCodes.value.includes(item.id))
      .map((item) => item.cnSuffix);
      console.log('update-answer');
    emit('update-answer', metrics);
  }
};
</script>

<style module lang="less">
.metric-selector {
  display: flex;
  align-items: center;

  :global(.n-select) {
    min-width: 200px;
  }
}
</style>
