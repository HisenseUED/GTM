<template>
  <BaseModal
    v-model:visible="visible"
    title="修改图表设置"
    width="890px"
    @confirm="handleConfirm"
    @cancel="handleCancel"
  >
    <div class="edit-chart-content">
      <!-- 监控指标 -->
      <InduceSelections
        ref="induceSelectRef"
        :configs="induceConfig"
        :association-induces="associationInduces"
        :initial-selected="initialInduces"
        :use-modal="true"
        @select-item="handleInduceSelect"
      />
      <!-- 监控维度 -->
      <DimSelections
        ref="dimSelectRef"
        :configs="dimConfig"
        :association-dimensions="associationDimensions"
        :dimension-and-enum-list-options="dimensionAndEnumListOptions"
        :initial-selected="initialDimensions"
        @select-item="handleDimSelect"
      />
    </div>
  </BaseModal>
</template>

<script setup lang="ts">
import { ref, computed, watch, reactive } from 'vue';
import { useMessage } from 'naive-ui';
import BaseModal from '@/components/common/modals/BaseModal.vue';
import InduceSelections from '@/views/chat/components/quickAsk/components/InduceSelections/InduceSelections.vue';
import DimSelections from '@/views/chat/components/quickAsk/components/DimSelections.vue';
import { useTopicStore } from '@chatbi/shared/store';

interface Props {
  visible: boolean;
  // 当前图表数据
  chartData?: any;
  // 初始选中的指标
  initialInduces?: Array<{
    induceCode: string;
    induceLabel: string;
  }>;
  // 初始选中的维度
  initialDimensions?: Array<{
    dimension: string;
    value: string;
    dimensionLabel: string;
    enumLabel: string;
  }>;
}

interface Emit {
  (e: 'update:visible', visible: boolean): void;
  (e: 'confirm', data: { indicators: any[]; dimensions: any[] }): void;
  (e: 'cancel'): void;
}

const props = withDefaults(defineProps<Props>(), {
  chartData: null,
  initialInduces: () => [],
  initialDimensions: () => [],
});

const emit = defineEmits<Emit>();

const topicStore = useTopicStore();
const message = useMessage();

// 子组件引用
const induceSelectRef = ref<any>(null);
const dimSelectRef = ref<any>(null);

// 选中的数据
const selectedIndicators = ref<any>(null);
const selectedDimensions = ref<any>(null);

// 关联指标列表
const associationInduces = ref<any>(null);
// 关联维度列表
const associationDimensions = ref<any>(null);

// 双向绑定 visible
const visible = computed({
  get() {
    return props.visible;
  },
  set(value: boolean) {
    emit('update:visible', value);
  },
});

// 指标配置
const induceConfig = reactive({
  key: 'indicator',
  title: '监控指标',
  type: 'indicator',
  required: true,
  multiSelect: true,
  options: [],
  allInduces: [],
});

// 维度配置
const dimConfig = reactive({
  key: 'dimension',
  title: '维度筛选',
  type: 'dimension',
  required: false,
  options: [],
});

// 所有维度列表
const dimensionAndEnumListOptions = computed(() => {
  return (topicStore.topicInfo.dimensionAndEnumList as any)?.options || [];
});

// 初始化配置数据
const initConfigData = () => {
  // 初始化指标选项
  const originalIndicatorOptions = topicStore.topicInfo.recommendMetrics || [];
  induceConfig.options = JSON.parse(JSON.stringify(originalIndicatorOptions));

  // 初始化所有指标分类列表
  const allInduces = topicStore.topicInfo.classifyinduceList || [];
  induceConfig.allInduces = JSON.parse(JSON.stringify(allInduces));

  // 初始化维度选项
  const originalDimOptions = topicStore.topicInfo.recommendDimensions?.options || [];
  dimConfig.options = JSON.parse(JSON.stringify(originalDimOptions));
};

// 处理指标选择
const handleInduceSelect = async (data: any) => {
  console.log('指标选择:', data);
  selectedIndicators.value = data;

  // 获取关联的维度列表
  if (data && Array.isArray(data) && data.length > 0) {
    const metricCodes = data.map((item: any) => item.induceCode);
    const associationDims = await topicStore.getAgentDimensionsByMetricCodes(metricCodes);
    console.log('关联维度列表:', associationDims);
    associationDimensions.value = associationDims;
  } else {
    associationDimensions.value = null;
  }
};

// 处理维度选择
const handleDimSelect = async (data: any) => {
  console.log('维度选择:', data);
  selectedDimensions.value = data;

  // 获取关联的指标列表
  if (data && Array.isArray(data) && data.length > 0) {
    const dimensionCodes = data.map((item: any) => item.dimension);
    const associationInds = await topicStore.getAgentMetricsByDimensionCodes(dimensionCodes);
    console.log('关联指标列表:', associationInds);
    associationInduces.value = associationInds;
  } else {
    associationInduces.value = null;
  }
};

// 确认提交
const handleConfirm = () => {
  const indicators = selectedIndicators.value || [];
  const dimensions = selectedDimensions.value || [];

  // 验证必填项
  if (induceConfig.required && indicators.length === 0) {
    message.warning('请选择监控指标');
    return;
  }

  emit('confirm', { indicators, dimensions });
  visible.value = false;
};

// 取消
const handleCancel = () => {
  emit('cancel');
};

// 重置状态
const resetState = () => {
  selectedIndicators.value = null;
  selectedDimensions.value = null;
  associationInduces.value = null;
  associationDimensions.value = null;
};

// 监听 visible 变化，初始化数据
watch(
  () => props.visible,
  (newVal) => {
    if (newVal) {
      initConfigData();
      // 如果有初始选中值，设置到子组件
      if (props.initialInduces && props.initialInduces.length > 0) {
        induceSelectRef.value?.initSelection(props.initialInduces);
      }
    } else {
      resetState();
    }
  },
);

// 暴露方法
defineExpose({
  resetState,
});
</script>

<style scoped lang="less">
.edit-chart-content {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
</style>
