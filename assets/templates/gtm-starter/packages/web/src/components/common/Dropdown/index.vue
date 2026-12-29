<template>
  <n-dropdown
    trigger="click"
    :placement="placement"
    :style="dropdownStyle"
    :options="dropdownOptions"
    :render-label="renderLabel"
    @select="handleSelect"
    :disabled="disabled"
    :on-clickoutside="onClickoutside"
  >
    <slot>
      <div class="more-dropdown">
        <div class="more-trigger" :class="{ disabled: disabled }">
          {{ title }}
          <SvgImg name="ico-more" :size="16" />
				</div>
      </div>
    </slot>
  </n-dropdown>
</template>

<script setup>
import { computed, h } from 'vue';
import { NDropdown } from 'naive-ui';

const props = defineProps({
  title: {
    type: String,
  },
  options: {
    type: Array,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  placement: {
    type: String,
    default: 'bottom-end',
  },
  dropdownStyle: {
    type: [String, Object],
    default: 'width: 96px; text-align: center; border-radius: 8px',
  },
});

const emits = defineEmits(['option-click', 'clickoutside']);

const dropdownOptions = computed(() => {
  return props.options.map((item) => {
    // 支持对象格式 { label, key, disabled } 或字符串格式
    return typeof item === 'string' ? { label: item, key: item } : { ...item };
  });
});

// 自定义选项渲染函数
const renderLabel = (option) => {
  // 判断是否是删除选项，设置不同样式
  const textColor = option.key === '删除' ? '#FC4F6D' : '#000000';
  return h('span', { style: { color: textColor } }, option.label);
};

const handleSelect = (key) => {
  emits('option-click', key);
};

const onClickoutside = () => {
  emits('clickoutside');
};
</script>

<style scoped lang="less">
.more-dropdown {
  position: relative;
  display: inline-block;
}

.more-trigger {
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 4px;
  &:hover {
    background-color: @content-background;
  }
  &.disabled {
    cursor: not-allowed;
    color: #999;
    &:hover {
      background-color: transparent;
    }
  }
}
</style>
