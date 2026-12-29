<template>
  <div :class="$style.induceList">
    <!-- 分类标签 -->
    <div :class="$style.categoryTabs">
      <div
        v-for="(category, index) in induceList"
        :key="category.value"
        :class="[$style.categoryTab, { [$style.activeTab]: activeTab === index }]"
        @click="(e) => handleTabClick(index, e)"
      >
        {{ category.label }}({{ category.options.length }})
      </div>
    </div>
    <!-- 指标列表 -->
    <div :class="$style.indicatorList" ref="scrollContainer">
      <div
        v-for="(category, categoryIndex) in induceList"
        :key="category.value"
        :id="`category-${categoryIndex}`"
        :class="$style.categorySection"
      >
        <div :class="$style.categoryTitle">{{ category.label }}</div>
        <div :class="$style.indicatorItems">
          <TagItem
            v-for="option in category.options"
            :key="option.value"
            :label="option.label"
            :value="option.value"
            :is-active="isSelected(option.value)"
            :disabled="isDisabled(option.value)"
            @select="handleSelect(option)"
            @close="handleClose(option.value)"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, nextTick } from 'vue';
import TagItem from '../elements/TagItem.vue';
import { debounce } from '@chatbi/shared/utils/functions/debounce';

// 定义props
const props = defineProps<{
  induceList: Array<{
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
}>();

// 定义emit
const emit = defineEmits<{
  (
    e: 'select-induce',
    induce: {
      induceCode: string;
      induceLabel: string;
    },
  ): void;
  (e: 'remove-induce', induceCode: string): void;
}>();

// 滚动容器
const scrollContainer = ref<HTMLElement | null>(null);
// 当前激活的标签
const activeTab = ref(0);
// 是否是触摸滚动
const touchScroll = ref(false);

// 防抖处理滚动事件
const debounceDomScrollCheck = debounce(domScrollCheck, 0);

onMounted(() => {
  if (scrollContainer.value) {
    scrollContainer.value.addEventListener('scroll', debounceDomScrollCheck);
    document.addEventListener('wheel', handleWheelStart, { passive: false });
  }
});

onBeforeUnmount(() => {
  if (scrollContainer.value) {
    scrollContainer.value.removeEventListener('scroll', debounceDomScrollCheck);
    document.removeEventListener('wheel', handleWheelStart);
  }
});

// 处理鼠标滚轮开始
function handleWheelStart() {
  touchScroll.value = true;
}

// 处理标签点击
function handleTabClick(index: number, e: Event) {
  e.stopPropagation();
  e.preventDefault();
  touchScroll.value = false;
  activeTab.value = index;
  scrollToCategory(index);
}

// 滚动到指定分类
function scrollToCategory(index: number) {
  const element = document.querySelector(`#category-${index}`);
  if (element && scrollContainer.value) {
    nextTick(() => {
      const containerTop = scrollContainer.value.getBoundingClientRect().top;
      const elementTop = element.getBoundingClientRect().top;
      const scrollDistance = elementTop - containerTop;
      scrollContainer.value.scrollTop += scrollDistance;
    });
  }
}

// 检测滚动位置，更新激活标签
function domScrollCheck() {
  if (!touchScroll.value || !scrollContainer.value) return;

  const categories = props.induceList
    .map((_, index) => document.querySelector(`#category-${index}`))
    .filter(Boolean) as HTMLElement[];

  if (categories.length === 0) return;

  const containerTop = scrollContainer.value.getBoundingClientRect().top;

  for (let i = categories.length - 1; i >= 0; i--) {
    const categoryTop = categories[i].getBoundingClientRect().top;
    if (categoryTop - 10 < containerTop) {
      activeTab.value = i;
      break;
    }
  }
}

// 检查指标是否被选中
function isSelected(induceCode: string): boolean {
  return props.selectedInduces.some((item) => item.induceCode === induceCode);
}

// 检查指标是否被禁用（非关联指标）
function isDisabled(induceCode: string): boolean {
  console.log('props.associationInduces', props.associationInduces);
  if (props.associationInduces) {
    // 检查指标是否在关联指标列表中
    const associatedInduceCodes = props.associationInduces.map((item) => item.metricCode);
    return !associatedInduceCodes.includes(induceCode);
  }
}

// 处理选择指标
function handleSelect(option: { label: string; value: string }) {
  if (!isSelected(option.value)) {
    emit('select-induce', {
      induceCode: option.value,
      induceLabel: option.label,
    });
  }
}

// 处理关闭指标
function handleClose(induceCode: string) {
  if (isSelected(induceCode)) {
    emit('remove-induce', induceCode);
  }
}
</script>

<style lang="less" module>
.induceList {
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 12px;
  .categoryTabs {
    display: flex;
    gap: 24px;
    position: relative;

    &::-webkit-scrollbar {
      display: none;
    }

    .categoryTab {
      padding: 8px 0;
      cursor: pointer;
      font-size: 14px;
      white-space: nowrap;
      color: #000000;
      transition: color 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      position: relative;

      &:hover {
        color: @hisense-green;
      }

      &.activeTab {
        color: @hisense-green;

        &::after {
          content: '';
          position: absolute;
          bottom: -1px;
          left: 0;
          width: 100%;
          height: 2px;
          background-color: @hisense-green;
          border-radius: 1px;
          transition: width 0.8s cubic-bezier(0.25, 0.8, 0.25, 1), left 0.8s cubic-bezier(0.25, 0.8, 0.25, 1);
        }
      }
    }
  }

  .indicatorList {
    // flex: 1;
    overflow-y: auto;
    height: 268px;
    .custom-scrollbar();

    .categorySection {
      margin-bottom: 20px;

      .categoryTitle {
        font-weight: 500;
        font-size: 14px;
        color: @text-color-light;
        margin-bottom: 8px;
      }

      .indicatorItems {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
      }
    }
  }
}
</style>
