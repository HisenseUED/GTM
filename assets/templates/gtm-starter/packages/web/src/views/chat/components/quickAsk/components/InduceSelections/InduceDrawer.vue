<template>
  <div :class="$style.drawerContainer">
    <n-drawer
      v-model:show="localShow"
      :height="'82.5%'"
      :placement="'bottom'"
      :mask-closable="true"
      :z-index="1000"
      to="#common-setting-target"
      :body-style="{ padding: 0 }"
      :class="$style.drawer"
      closable
      :auto-focus="false"
      @close="handleClose"
    >
      <n-drawer-content title="更多指标选择" closable :header-style="headerStyle" :body-content-style="contentStyle">
        <div :class="$style.drawerContent">
          <div :class="$style.contentContainer">
            <div :class="$style.induceListContainer">
              <div :class="$style.searchContainer">
                <n-input
                  v-model:value="searchValue"
                  placeholder="请输入内容"
                  :clearable="true"
                  :class="$style.searchInput"
                >
                  <template #prefix>
                    <SvgImg name="ico-search" color="#333" size="16" />
                  </template>
                </n-input>
              </div>

              <InduceList
                :induceList="filteredInduceList"
                :selectedInduces="localSelectedInduces"
                :maxSelection="maxSelection"
                :multi-select="multiSelect"
                :associationInduces="associationInduces"
                @select-induce="handleSelectInduce"
                @remove-induce="handleRemoveInduce"
              />
            </div>
            <div v-if="multiSelect" :class="$style.seprator"></div>
            <div v-if="multiSelect" :class="$style.selectedListContainer">
              <SelectedInduceList
                :selectedInduces="localSelectedInduces"
                @remove-induce="handleRemoveInduce"
                @clear-all="handleClearAll"
              />
            </div>
          </div>
        </div>
      </n-drawer-content>
    </n-drawer>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { NDrawer, NDrawerContent, NButton, NInput, useMessage } from 'naive-ui';
import InduceList from './InduceList.vue';
import SelectedInduceList from './SelectedInduceList.vue';
import { useTopicStore } from '@chatbi/shared/store';
const headerStyle = {
  height: '40px',
  padding: 0,
  fontSize: '16px',
  overflow: 'hidden',
  border: 'none',
};
const contentStyle = {
  padding: '16px 0',
  overflow: 'hidden',
};
// 定义props
const props = defineProps<{
  show: boolean;
  allInduces: Array<{
    label: string;
    value: string;
    options: Array<{
      label: string;
      value: string;
    }>;
  }>;
  selectedInduces: Array<{
    induceCode: string;
    induceLabel: string;
  }>;
  maxSelection: number;
  multiSelect: boolean;
  associationInduces?: Array<{
    metricCode: string;
    metricName: string;
  }>;
  drawerHeight: {
    type: Number;
    default: 428;
  };
}>();

// 定义emit
const emit = defineEmits<{
  (e: 'update:show', value: boolean): void;
  (
    e: 'update:selectedInduces',
    value: Array<{
      induceCode: string;
      induceLabel: string;
    }>,
  ): void;
}>();

// 获取topicStore
const topicStore = useTopicStore();
// 获取消息提示
const message = useMessage();

// 搜索值
const searchValue = ref('');

// 本地状态管理
const localShow = ref(props.show);
const localSelectedInduces = ref<
  Array<{
    induceCode: string;
    induceLabel: string;
  }>
>(props.selectedInduces);

// 监听props.show的变化
watch(
  () => props.show,
  (newValue) => {
    localShow.value = newValue;
    if (!newValue) {
      searchValue.value = '';
    }
  },
);

// 监听localShow的变化
watch(localShow, (newValue) => {
  emit('update:show', newValue);
});

// 监听props.selectedInduces的变化
watch(
  () => props.selectedInduces,
  (newValue) => {
    // 只有当newValue与localSelectedInduces不同时才更新，避免循环
    const isDifferent = JSON.stringify(newValue) !== JSON.stringify(localSelectedInduces.value);
    if (isDifferent) {
      localSelectedInduces.value = newValue;
    }
  },
  { deep: true },
);

// 过滤后的指标列表
const filteredInduceList = computed(() => {
  const allInduces = props.allInduces || [];
  console.log('allInduces', allInduces);
  if (!searchValue.value) {
    return allInduces;
  }

  return allInduces
    .map((category) => {
      const filteredOptions = category.options.filter((option) => option.label.includes(searchValue.value));

      if (filteredOptions.length > 0) {
        return {
          ...category,
          options: filteredOptions,
        };
      }

      return null;
    })
    .filter(Boolean) as typeof allInduces;
});

// 处理关闭Drawer
const handleClose = () => {
  emit('update:show', false);
};

// 处理选择指标
const handleSelectInduce = (induce: { induceCode: string; induceLabel: string }) => {
  if (props.multiSelect) {
    // 多选
    if (localSelectedInduces.value.length >= props.maxSelection) {
      message.warning(`最多只能选择${props.maxSelection}个指标`);
      return;
    }

    // 检查是否已经选中
    const isAlreadySelected = localSelectedInduces.value.some((item) => item.induceCode === induce.induceCode);
    if (!isAlreadySelected) {
      const newSelectedInduces = [...localSelectedInduces.value, induce];
      localSelectedInduces.value = newSelectedInduces;
      emit('update:selectedInduces', newSelectedInduces);
    }
  } else {
    // 单选
    const newSelectedInduces = [induce];
    localSelectedInduces.value = newSelectedInduces;
    emit('update:selectedInduces', newSelectedInduces);
  }
};

// 处理移除指标
const handleRemoveInduce = (induceCode: string) => {
  const newSelectedInduces = localSelectedInduces.value.filter((item) => item.induceCode !== induceCode);
  localSelectedInduces.value = newSelectedInduces;
  emit('update:selectedInduces', newSelectedInduces);
};

// 处理清空所有
const handleClearAll = () => {
  const newSelectedInduces: Array<{
    induceCode: string;
    induceLabel: string;
  }> = [];
  localSelectedInduces.value = newSelectedInduces;
  emit('update:selectedInduces', newSelectedInduces);
};
</script>

<style lang="less" module>
.drawer {
  --n-border-radius: 16px;
  padding: 0 16px;

  :global(.n-drawer-header__close) {
    margin-right: 5px;
  }
}

.drawerHeader {
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 40px;

  .drawerTitle {
    font-size: 16px;
    font-weight: 500;
    color: #333;
  }
}

.drawerContent {
  height: 100%;
  display: flex;
  flex-direction: column;
  .searchContainer {
    margin-bottom: 12px;
    .searchInput {
      border-radius: 8px;
      height: 28px;
      :global(.n-input__input-el) {
        height: 28px;
        line-height: 28px;
        display: flex;
        align-items: center;
      }
      :global(.n-input-wrapper) {
        padding: 0 8px;
      }
    }
  }

  .contentContainer {
    flex: 1;
    display: flex;
    gap: 24px;
    min-height: 0;

    .induceListContainer {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
    }

    .seprator {
      width: 1px;
      background-color: #ebebeb;
    }
    .selectedListContainer {
      width: 200px;
      min-width: 200px;
      height: 100%;
    }
  }
}
</style>
