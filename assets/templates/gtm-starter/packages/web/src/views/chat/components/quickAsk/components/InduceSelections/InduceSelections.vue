<template>
  <div :class="$style.induceSelect">
    <SectionTitle :title="configs.title" :required="configs.required" :class="$style.sectionTitle" />
    <div :class="$style.choicesContainer">
      <!-- 推荐指标 -->
      <TagItem
        v-for="item in recommendedInduces"
        :key="item.value"
        :label="item.label"
        :show-label="true"
        :value="item.value"
        :is-active="isInduceSelected(item.value)"
        :disabled="item.disabled"
        @select="addInduce(item)"
        @close="removeInduce(item.value)"
      />
      <Seprator />
      <TagItem key="moreInduce" label="更多指标选择" value="moreInduce" @select="addMoreInduces">
        <template #prefix>
          <SvgImg name="ico-hexagon" width="12.5" height="10.5" />
        </template>
      </TagItem>
      <!-- 非推荐已选指标 -->
      <TagItem
        v-for="item in moreInduces"
        :key="item.induceValue"
        :label="item.label"
        :show-label="true"
        :value="item.induceValue"
        :is-active="true"
        @close="removeMoreInduce(item.induceValue)"
      />
    </div>
    <!-- 指标选择Drawer -->
    <InduceDrawer
      v-model:show="showInduceDrawer"
      :all-induces="props.configs.allInduces"
      :selected-induces="allSelectedInduces"
      @update:selected-induces="handleDrawerSelect"
      :max-selection="maxSelection"
      :multi-select="multiSelect"
      :association-induces="associationInduces"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, reactive, watch } from 'vue';
import TagItem from '../elements/TagItem.vue';
import SectionTitle from '../elements/SectionTitle.vue';
import InduceDrawer from './InduceDrawer.vue';
import { QUICK_GET_LIMIT } from '@chatbi/shared/constants/enum';
import Seprator from '../elements/Seprator.vue';
// 定义props接收父组件数据
const props = defineProps<{
  configs: {
    key: string;
    title: string;
    type: string;
    dataPath: string;
    selectedPath: string;
    selectFunction: string;
    required: boolean;
    multiSelect: boolean;
    options: Array<{
      label: string;
      value: string;
      disabled?: boolean;
      enum: Array<{
        label: string;
        value: string;
      }>;
    }>;
    allInduces: Array<{
      label: string;
      value: string;
      options: Array<{
        label: string;
        value: string;
      }>;
    }>;
  };
  associationInduces?: Array<{
    metricCode: string;
    metricName: string;
  }>;
}>();
const emit = defineEmits<{
  (e: 'select-item', value: any): void;
}>();

// 状态管理
const selectedRecommendInduces = ref<string[]>([]); //存储已选择的 推荐指标 的induceCode
const recommendInduceValues = reactive<Record<string, string>>({}); //存储 推荐指标 对应的指标枚举值
const moreInduces = ref<any[]>([]); //存储用户通过"更多指标选择"添加的指标
const showInduceDrawer = ref(false); //控制指标选择Drawer的显示
const maxSelection = QUICK_GET_LIMIT.INCIVATOR; //最大选择数量
const multiSelect = ref(props.configs.multiSelect); //是否多选

// 所有已选指标
const allSelectedInduces = computed({
  get: () => {
    // 构建已选指标列表
    return [
      ...selectedRecommendInduces.value.map((induceCode) => {
        // 找到指标的label
        const induceItem = recommendedInduces.value.find((item) => item.value === induceCode);
        const induceLabel = induceItem?.label || '';
        return {
          induceCode,
          induceLabel,
        };
      }),
      ...moreInduces.value
        .filter((item) => item.induceValue)
        .map((item) => {
          return {
            induceCode: item.induceValue,
            induceLabel: item.label,
          };
        }),
    ];
  },
  set: (newValue) => {
    // 清空现有选择
    selectedRecommendInduces.value = [];
    moreInduces.value = [];

    // 重新设置选择
    newValue.forEach((item) => {
      // 检查是否是推荐指标
      const isRecommend = recommendedInduces.value.some((induce) => induce.value === item.induceCode);
      if (isRecommend) {
        selectedRecommendInduces.value.push(item.induceCode);
        recommendInduceValues[item.induceCode] = null;
      } else {
        moreInduces.value.push({
          induceValue: item.induceCode,
          label: item.induceLabel,
          enumValue: null,
        });
      }
    });
  },
});
// 推荐指标列表
const recommendedInduces = computed(() => {
  return props.configs.options || [];
});

// 添加指标
const addInduce = (item: any) => {
  console.log('addInduce', item);
  // 根据multiSelect字段控制单选/多选
  if (multiSelect.value) {
    // 多选逻辑
    if (selectedRecommendInduces.value.length + moreInduces.value.length < 5) {
      selectedRecommendInduces.value.push(item.value);
      recommendInduceValues[item.value] = null;
      emitSelectionChange();
    }
  } else {
    // 单选逻辑，新指标覆盖原来的指标
    selectedRecommendInduces.value = [item.value];
    // 清空recommendInduceValues，只保留当前选中的指标
    Object.keys(recommendInduceValues).forEach((key) => {
      delete recommendInduceValues[key];
    });
    recommendInduceValues[item.value] = null;
    // 清空moreInduces，确保只有最新点击的指标
    moreInduces.value = [];
    emitSelectionChange();
  }
  console.log('selectedRecommendInduces', selectedRecommendInduces.value);
};

// 移除指标
const removeInduce = (induceValue: string) => {
  console.log('removeInduce', induceValue);

  const index = selectedRecommendInduces.value.indexOf(induceValue);
  console.log('index', index);
  if (index > -1) {
    selectedRecommendInduces.value.splice(index, 1);
    delete recommendInduceValues[induceValue];
    emitSelectionChange();
  }
};

// 移除非推荐指标（更多指标选择后列出的已选指标）
const removeMoreInduce = (induceValue: string) => {
  const index = moreInduces.value.findIndex((item) => item.induceValue === induceValue);
  if (index > -1) {
    moreInduces.value.splice(index, 1);
    emitSelectionChange();
  }
};

// 检查指标是否被选中
const isInduceSelected = (induceCode: string): boolean => {
  // 检查推荐指标是否被选中
  if (selectedRecommendInduces.value.includes(induceCode)) {
    return true;
  }

  // 检查更多指标是否被选中
  return moreInduces.value.some((item) => item.induceValue === induceCode);
};

// 打开指标选择Drawer
const addMoreInduces = () => {
  showInduceDrawer.value = true;
};

// 处理Drawer选择变化
const handleDrawerSelect = (
  selectedInduces: Array<{
    induceCode: string;
    induceLabel: string;
  }>,
) => {
  // 清空现有选择
  selectedRecommendInduces.value = [];
  moreInduces.value = [];

  // 重新设置选择
  selectedInduces.forEach((item) => {
    // 检查是否是推荐指标
    const isRecommend = recommendedInduces.value.some((induce) => induce.value === item.induceCode);
    if (isRecommend) {
      selectedRecommendInduces.value.push(item.induceCode);
      recommendInduceValues[item.induceCode] = null;
    } else {
      moreInduces.value.push({
        induceValue: item.induceCode,
        label: item.induceLabel,
        enumValue: null,
      });
    }
  });

  emitSelectionChange();
};

// 触发选择变化事件
const emitSelectionChange = async () => {
  console.log('emitSelectionChange', recommendInduceValues);
  console.log('moreInduces', moreInduces.value);
  // 构建已选指标列表
  const selected = [
    ...selectedRecommendInduces.value.map((induceCode) => {
      // 找到指标的label
      const induceItem = recommendedInduces.value.find((item) => item.value === induceCode);
      const induceLabel = induceItem?.label || '';
      return {
        induceCode,
        induceLabel,
      };
    }),
    ...moreInduces.value
      .filter((item) => item.induceValue)
      .map((item) => ({
        induceCode: item.induceValue,
        induceLabel: item.label,
      })),
  ];
  console.log('recommendInduceValues', recommendInduceValues);
  console.log('selected', selected);
  const selectedInduces = selected.filter((item) => item.induceCode);
  emit('select-item', selectedInduces.length ? selectedInduces : null);
};

// 重置指标选择
const resetInduceSelection = () => {
  selectedRecommendInduces.value = [];
  // 清空recommendInduceValues
  Object.keys(recommendInduceValues).forEach((key) => {
    delete recommendInduceValues[key];
  });
  moreInduces.value = [];
  showInduceDrawer.value = false;
  // 触发选择变化事件，通知父组件
  emit('select-item', null);
};

// 暴露方法给父组件
defineExpose({
  selectedRecommendInduces,
  recommendInduceValues,
  addInduce,
  removeInduce,
  resetInduceSelection,
});
</script>

<style lang="less" module>
.induceSelect {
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

  .induceItem {
    display: flex;
    align-items: center;
    padding: 6px 12px;
    border-radius: 4px;
    background: @common-background-color;
    cursor: pointer;
    transition: all 0.2s;
    font-size: 12px;
    white-space: nowrap;
    flex-shrink: 0;

    &:hover {
      background: rgba(0, 170, 166, 0.1);
    }

    &.active {
      background: @light-green;
      color: @active-green;
    }
  }

  .induceLabel {
    margin-right: 8px;
  }

  .addIcon {
    margin-left: 8px;
    color: @hisense-green;
    cursor: pointer;

    &:hover {
      opacity: 0.8;
    }
  }

  .closeIcon {
    margin-left: 8px;
    color: #999;
    cursor: pointer;

    &:hover {
      color: #ff4d4f;
    }
  }
}
</style>
