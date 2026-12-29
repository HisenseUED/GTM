<template>
  <div :class="$style.dimensionSelect">
    <SectionTitle v-if="configs.showTitle !== false" :title="configs.title" :required="configs.required" :class="$style.sectionTitle" />
    <div :class="$style.choicesContainer">
      <!-- 推荐维度 -->
      <TagItem
        v-for="item in recommendedDimensions"
        :key="item.value"
        :label="item.label"
        :show-label="true"
        :value="item.value"
        :is-active="selectedRecommendDims.includes(item.value)"
        :disabled="item.disabled"
        @select="addDimension(item)"
        @close="removeDimension(item.value)"
      >
        <template #active-content>
          <div v-if="selectedRecommendDims.includes(item.value)">/</div>
          <CustomSelect
            v-if="selectedRecommendDims.includes(item.value)"
            v-model:modelValue="recommendDimValues[item.value]"
            placeholder="请选择维值"
            :width="110"
            :options="item.enum"
            @select="emitSelectionChange"
          />
        </template>
      </TagItem>
      <Seprator />
      <!-- 更多维度选择的TagItem -->
      <TagItem
        v-for="(item, index) in moreDimensions"
        :key="`more-${index}`"
        :show-label="false"
        :value="item.value || `more-${index}`"
        :is-active="true"
        @close="removeMoreDimension(index)"
      >
        <template #active-content>
          <CustomSelect
            v-model:modelValue="item.dimensionValue"
            :options="availableDimensions"
            placeholder="请选择维度"
            :width="110"
            @select="
              (value) => {
                const option = availableDimensions.find((opt) => opt.value === value);
                handleMoreDimensionChange(option, item);
              }
            "
          />
          <div>/</div>
          <CustomSelect
            v-model:modelValue="item.enumValue"
            :options="getMoreDimensionEnums(item.dimensionValue)"
            placeholder="请选择维值"
            :width="110"
            :disabled="!item.dimensionValue"
            @select="
              (value) => {
                const option = getMoreDimensionEnums(item.dimensionValue).find((opt) => opt.value === value);
                console.log('option==', option);
                handleMoreDimensionEnumChange(option, item);
              }
            "
          />
        </template>
      </TagItem>
      <!-- 更多维度选择按钮 -->
      <TagItem key="moreDim" label="更多维度选择" value="moreDim" @select="addMoreDimension">
        <template #prefix>
          <SvgImg name="ico-tree" width="12.5" height="10.5" />
        </template>
      </TagItem>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, reactive } from 'vue';
import { useMessage } from 'naive-ui';
import TagItem from './elements/TagItem.vue';
import SectionTitle from './elements/SectionTitle.vue';
import { useTopicStore } from '@chatbi/shared/store';
import { QUICK_GET_LIMIT, CUSTOM_CONS } from '@chatbi/shared/constants/enum';
import Seprator from './elements/Seprator.vue';
import CustomSelect from './elements/CustomSelect.vue';

const topicStore = useTopicStore();

// 定义props接收父组件数据
const props = defineProps<{
  configs: {
    key: string;
    title: string;
    type: string;
    required: boolean;
    showTitle?: boolean;
    options: Array<{
      label: string;
      value: string;
      disabled?: boolean;
      enum: Array<{
        label: string;
        value: string;
      }>;
    }>;
  };
  associationDimensions?: Array<{
    dimensionCode: string;
    dimensionName: string;
  }>;
  currentCalcMethod?: {
    label: string;
    value: string;
  } | null;
  dimensionAndEnumListOptions: Array<{
    label: string;
    value: string;
    diabled: Boolean;
    enName: string;
    enum: Array<{
      label: string;
      value: string;
    }>;
  }>;
  /**
   * 维度选中时的维值补查函数（兜底 10000 上限导致缺失的维值）。
   * 不传时默认走 topicStore.refetchDimensionEnumsByCode（适用于 QuickGet/QuickPredict/QuickAnalyse/EditChartModal）。
   * 监控场景（indicatorMonitorForm）使用 monitorStore 维度数据源，不共享 topicStore，
   * 应传入 monitorStore 对应 action；当前 monitorStore 暂未实现按需补查，可传 no-op 保持 pre-existing 行为。
   */
  refetchHandler?: (dimensionCode: string) => void | Promise<void>;
}>();

// 默认走 topicStore 补查；允许父组件按需替换（如快捷监控使用 monitorStore 数据源时禁用或替换）
const triggerDimensionEnumRefetch = (code: string) => {
  const handler = props.refetchHandler ?? topicStore.refetchDimensionEnumsByCode.bind(topicStore);
  return handler(code);
};

const emit = defineEmits<{
  (e: 'select-item', value: any): void;
}>();

// 获取消息提示
const message = useMessage();

// 状态管理
const selectedRecommendDims = ref<string[]>([]); //存储已选择的 推荐维度 的dimensionCode
const recommendDimValues = reactive<Record<string, string>>({}); //存储 推荐维度 对应的维度枚举值
const moreDimensions = ref<any[]>([]); //存储用户通过"更多维度选择"添加的维度

// 推荐维度列表（更多维度中已选的 code 在推荐里同步禁用，避免双向重复选择）
const recommendedDimensions = computed(() => {
  console.log('props.configs.options', props.configs.options);
  const options = props.configs.options || [];
  const selectedMoreCodes = new Set(
    moreDimensions.value.filter((item) => item.dimensionValue).map((item) => item.dimensionValue),
  );
  return options.map((item: any) => ({
    ...item,
    disabled: item.disabled || selectedMoreCodes.has(item.value),
  }));
});
// 可用维度列表（已选维度和非关联维度设置为disabled）
const availableDimensions = computed(() => {
  // 获取所有维度
  const allDimensions = props.dimensionAndEnumListOptions || [];
  console.log('allDimensions', allDimensions);
  // 收集所有已选维度（推荐维度 + 更多维度），用于互斥：已选维度在更多维度下拉里禁用
  const selectedDimCodes = new Set([
    ...selectedRecommendDims.value,
    ...moreDimensions.value.filter((item) => item.dimensionValue).map((item) => item.dimensionValue),
  ]);

  // 为已选维度和非关联维度设置disabled为true
  return allDimensions.map((dimension) => {
    let disabled = dimension.disabled || selectedDimCodes.has(dimension.value);

    // 如果关联维度存在
    if (props.associationDimensions !== undefined && props.associationDimensions !== null) {
      if (props.associationDimensions.length > 0) {
        // 关联维度不为空，只启用关联的维度
        const associatedDimCodes = props.associationDimensions.map((item) => item.dimensionCode);
        disabled = disabled || !associatedDimCodes.includes(dimension.value);
      } else {
        // 关联维度是空数组，说明没有关联维度，将所有维度置灰
        disabled = true;
      }
    }

    return {
      ...dimension,
      disabled,
    };
  });
});

// 获取更多维度的枚举值
const getMoreDimensionEnums = (dimensionValue: string) => {
  if (!dimensionValue) return [];
  const dimension = props.dimensionAndEnumListOptions.find((d) => d.value === dimensionValue);
  if (!dimension || !dimension.enum) return [];

  // 获取当前选择的计算方式
  const calcMethodValue = props.currentCalcMethod?.value || '';

  // 根据计算方式禁用相应的维度值
  return dimension.enum.map((enumItem: any) => {
    let disabled = false;

    // 如果选择了变化趋势，禁用"各XXXX"类型的维度值
    if (calcMethodValue === 'trend' && enumItem.value === 'lues') {
      disabled = true;
    }
    // 如果选择了排名、恶化、未达目标的是谁，禁用具体的维度枚举值
    else if (
      (calcMethodValue === 'ranking' || calcMethodValue === 'deterioration' || calcMethodValue === 'target_miss') &&
      enumItem.value !== CUSTOM_CONS.ALL_VALUES
    ) {
      disabled = true;
    }

    return {
      ...enumItem,
      disabled,
    };
  });
};

// 添加维度
const addDimension = (item: any) => {
  // console.log('addDimension', item);
  if (selectedRecommendDims.value.length + moreDimensions.value.length < QUICK_GET_LIMIT.DIMENSION) {
    selectedRecommendDims.value.push(item.value);
    recommendDimValues[item.value] = '';
    // 单条维度按需补查维值（兜底批量初始化 10000 条上限导致的缺失）
    triggerDimensionEnumRefetch(item.value);
    emitSelectionChange();
  }
};

// 移除维度
const removeDimension = (dimensionValue: string) => {
  const index = selectedRecommendDims.value.indexOf(dimensionValue);
  if (index > -1) {
    selectedRecommendDims.value.splice(index, 1);
    delete recommendDimValues[dimensionValue];
    emitSelectionChange();
  }
};

// 添加更多维度
const addMoreDimension = () => {
  if (selectedRecommendDims.value.length + moreDimensions.value.length < 5) {
    moreDimensions.value.push({
      dimensionValue: '',
      enumValue: '',
      enumLabel: null,
      enName: null,
      label: null,
      value: null,
      type: null,
    });
  } else {
    message.info('最多只能选择5个维度');
  }
};

// 移除更多维度
const removeMoreDimension = (index: number) => {
  // 从moreDimensions中移除
  moreDimensions.value.splice(index, 1);
  console.log('removeMoreDimension', moreDimensions.value);
  emitSelectionChange();
};

// 处理更多维度变化
const handleMoreDimensionChange = (option: Object, item: Object) => {
  console.log('handleMoreDimensionChange', option);
  // 清除枚举值
  item.enumValue = '';
  // 更新标签文本
  if (option) {
    item.label = option.label;
    item.type = option.type;
    item.enName = option.enName;
    // 单条维度按需补查维值（兜底批量初始化 10000 条上限导致的缺失）
    if ((option as any)?.value) {
      triggerDimensionEnumRefetch((option as any).value);
    }
  } else {
    item.label = '请选择维度';
    item.type = null;
    item.enName = null;
  }
  emitSelectionChange();
};

// 处理更多维度枚举值变化
const handleMoreDimensionEnumChange = (option: Onject, item: Onject) => {
  item.enumLabel = option?.label;
  item.value = option?.value;
  item.enumValue = option?.value;
  emitSelectionChange();
};

// 触发选择变化事件
const emitSelectionChange = async () => {
  // 构建已选维度列表
  const selected = [
    ...selectedRecommendDims.value.map((dimension) => {
      // 找到维度的label
      const dimensionItem = recommendedDimensions.value.find((item) => item.value === dimension);
      const dimensionLabel = dimensionItem?.label || '';
      const type = dimensionItem?.type;
      // 找到枚举值的label
      const enumValue = recommendDimValues[dimension];
      let enumLabel = '';
      if (enumValue && dimensionItem?.enum) {
        const enumItem = dimensionItem.enum.find((item) => item.value === enumValue);
        enumLabel = enumItem?.label || '';
      }
      const enName = dimensionItem?.enName;
      return {
        dimension,
        value: enumValue,
        dimensionLabel,
        enumLabel,
        enName,
        type,
      };
    }),
    ...moreDimensions.value
      .filter((item) => item.dimensionValue)
      .map((item) => {
        console.log('item===', item);
        return {
          dimension: item.dimensionValue,
          value: item.enumValue,
          dimensionLabel: item.label,
          enumLabel: item.enumLabel,
          enName: item.enName,
          type: item.type,
        };
      }),
  ];
  console.log('recommendDimValues', recommendDimValues);
  console.log('selected', selected);
  emit('select-item', selected);
};

// 重置维度选择
const resetDimensionSelection = () => {
  selectedRecommendDims.value = [];
  // 清空recommendDimValues
  Object.keys(recommendDimValues).forEach((key) => {
    delete recommendDimValues[key];
  });
  moreDimensions.value = [];
  // 触发选择变化事件，通知父组件
  emit('select-item', null);
};

/**
 * 编辑/详情模式回显：根据后端维度配置回填已选维度与维值。
 * 数据格式：[{ dimensionCode, values: [enumValue, ...] }]，仅取首个 value。
 * 维度 code 可能落在推荐维度（写入 selectedRecommendDims）或更多维度（写入 moreDimensions）。
 * 维值 enum 初始为空，需异步补查；补查完成后重算 enumLabel 并 emitSelectionChange。
 */
const init = async (dimensions: Array<{ dimensionCode: string; values?: string[] }>) => {
  resetDimensionSelection();
  if (!Array.isArray(dimensions) || !dimensions.length) return;

  const recommendedCodes = (recommendedDimensions.value || []).map((item: any) => item.value);
  const allOptions = props.dimensionAndEnumListOptions || [];

  dimensions.forEach((dim) => {
    if (!dim?.dimensionCode) return;
    const code = dim.dimensionCode;
    const firstValue = Array.isArray(dim.values) && dim.values.length ? dim.values[0] : '';

    if (recommendedCodes.includes(code)) {
      selectedRecommendDims.value.push(code);
      recommendDimValues[code] = firstValue;
    } else {
      const option: any = allOptions.find((item: any) => item.value === code);
      moreDimensions.value.push({
        dimensionValue: code,
        enumValue: firstValue,
        enumLabel: null,
        enName: option?.enName ?? null,
        label: option?.label ?? null,
        value: firstValue || null,
        type: option?.type ?? null,
      });
    }
  });

  // 异步补查所有维度的维值列表（store 内部已去重，可重复调用）
  await Promise.all(
    dimensions
      .filter((dim) => dim?.dimensionCode)
      .map((dim) => triggerDimensionEnumRefetch(dim.dimensionCode)),
  );

  // 补查完成后重算 moreDimensions[i].enumLabel（后端只给 value，不给 label）
  moreDimensions.value.forEach((item: any) => {
    if (!item.dimensionValue) return;
    const option: any = allOptions.find((d: any) => d.value === item.dimensionValue);
    const enumItem: any = option?.enum?.find((e: any) => e.value === item.enumValue);
    if (enumItem) {
      item.enumLabel = enumItem.label;
      item.value = enumItem.value;
    }
  });

  emitSelectionChange();
};

// 暴露方法给父组件
defineExpose({
  selectedRecommendDims,
  recommendDimValues,
  addDimension,
  removeDimension,
  resetDimensionSelection,
  init,
});
</script>

<style lang="less" module>
.dimensionSelect {
  .sectionTitle {
    margin-bottom: 8px;
  }
  .choicesContainer {
    display: flex;
    gap: 16px;
    flex-wrap: wrap;
    &::-webkit-scrollbar {
      display: none;
    }
  }
}
</style>
