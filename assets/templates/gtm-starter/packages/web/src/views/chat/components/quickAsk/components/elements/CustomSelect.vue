<template>
  <div :class="$style.selectWrapper">
    <n-select
      :value="localValue"
      :options="options"
      :placeholder="placeholder"
      :disabled="disabled"
      :filterable="filterable"
      :multiple="multiple"
      :max-tag-count="maxTagCount"
      :render-tag="multiple ? renderTag || internalRenderTag : undefined"
      @update:value="handleSelect"
      :class="$style.select"
      :size="size"
      :style="{
        width: multiple ? 'auto' : width + 'px',
        minWidth: multiple ? width + 'px' : undefined,
      }"
      :render-option="renderOption"
      :menu-props="{ class: 'custom-select-menu' }"
    >
      <template #empty>
        <NoData :text="$t('common.noData')"></NoData>
      </template>
    </n-select>
  </div>
</template>

<script setup lang="ts">
import { NSelect, NTooltip, useMessage } from 'naive-ui';
import { ref, watch, nextTick, h, type PropType } from 'vue';
import type { SelectOption, SelectSize } from 'naive-ui';
import type { VNode, VNodeChild } from 'vue';

interface OptionItem {
  label: string;
  value: string | number;
  disabled?: boolean;
  [key: string]: unknown;
}

const props = defineProps({
  modelValue: {
    type: [String, Number, Array] as PropType<string | number | Array<string | number>>,
    default: '',
  },
  options: {
    type: Array as () => OptionItem[],
    default: () => [],
  },
  placeholder: {
    type: String,
    default: '请选择',
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  filterable: {
    type: Boolean,
    default: true,
  },
  size: {
    type: String as () => SelectSize,
    default: 'tiny',
  },
  width: {
    type: Number,
    default: 64,
  },
  multiple: {
    type: Boolean,
    default: false,
  },
  max: {
    type: Number,
    default: undefined,
  },
  maxTagCount: {
    type: Number,
    default: undefined,
  },
  maxMessage: {
    type: String,
    default: '最多只能选择{max}项',
  },
  renderTag: {
    type: Function as PropType<(props: { option: SelectOption; handleClose: () => void }) => VNodeChild>,
    default: undefined,
  },
});

const emit = defineEmits(['update:modelValue', 'select']);

const message = useMessage();

// 本地值，用于双向绑定
const localValue = ref<string | number | Array<string | number> | null>(
  props.multiple ? (Array.isArray(props.modelValue) ? [...props.modelValue] : []) : props.modelValue || null,
);

// 监听 modelValue 变化，更新本地值
watch(
  () => props.modelValue,
  (newValue) => {
    if (props.multiple) {
      localValue.value = Array.isArray(newValue) ? [...newValue] : [];
    } else {
      localValue.value = newValue || null;
    }
  },
);

// 监听 options 变化，确保 localValue 与 options 中的值匹配
watch(
  () => props.options,
  () => {
    nextTick(() => {
      if (props.multiple) {
        // 多选模式：过滤掉不在 options 中的值
        if (Array.isArray(localValue.value) && localValue.value.length > 0) {
          const validValues = localValue.value.filter((v) => props.options.some((opt) => opt.value === v));
          if (validValues.length !== localValue.value.length) {
            localValue.value = validValues;
            emit('update:modelValue', validValues);
            emit('select', validValues);
          }
        }
      } else {
        // 单选模式：原有逻辑
        if (localValue.value !== null) {
          const optionExists = props.options.some((opt) => opt.value === localValue.value);
          if (!optionExists && props.options.length > 0) {
            localValue.value = props.options[0].value;
            emit('update:modelValue', localValue.value);
            emit('select', localValue.value, props.options[0]);
          }
        }
      }
    });
  },
  { deep: true },
);

const handleSelect = (value: string | number | Array<string | number>) => {
  // 多选模式下手动校验最大数量限制，并给出提示
  if (props.multiple && props.max !== undefined && Array.isArray(value) && value.length > props.max) {
    const msg = props.maxMessage.replace('{max}', String(props.max));
    message.warning(msg);
    return; // 拒绝选择，不更新值
  }
  localValue.value = value;
  emit('update:modelValue', value);
  if (props.multiple && Array.isArray(value)) {
    const selectedOptions = value.map((v) => props.options.find((opt) => opt.value === v)).filter(Boolean);
    emit('select', value, selectedOptions);
  } else {
    const option = props.options.find((opt) => opt.value === value);
    emit('select', value, option);
  }
};

function renderOption({ node, option }: { node: VNode; option: SelectOption }) {
  // 获取文本内容
  const label = typeof option.label === 'string' ? option.label : String(option.label ?? '');

  // 使用 canvas 测量文本宽度
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.font = '12px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    const textWidth = ctx.measureText(label).width;
    // 下拉菜单最大宽度 240px，减去各种 padding 16px，选项大约150
    const maxWidth = 150;
    if (textWidth > maxWidth) {
      return h(NTooltip, null, {
        trigger: () => node,
        default: () => label,
      });
    }
  }
  // 文本未超出，直接返回节点
  return node;
}

// 多选模式自定义tag渲染：×字符close图标，hover变绿（与TagItem一致）
const internalRenderTag = ({ option, handleClose }: { option: SelectOption; handleClose: () => void }): VNodeChild => {
  const label = typeof option.label === 'string' ? option.label : String(option.label ?? '');
  return h('div', { class: 'custom-select-tag' }, [
    h('span', { class: 'custom-select-tag__content' }, label),
    h(
      'span',
      {
        class: 'custom-select-tag__close',
        onClick: (e: Event) => {
          e.stopPropagation();
          handleClose();
        },
      },
      '×',
    ),
  ]);
};
</script>

<style lang="less" module>
@import '@/styles/variable.less';
.selectWrapper {
  margin-top: -1px;
  :global(.n-select .n-base-selection) {
    --n-border: unset !important;
    --n-border-focus: unset !important;
    --n-border-hover: unset !important;
    --n-border-active: unset !important;
    --n-text-color: @active-green !important;
    --n-height: 17px !important;
    --n-box-shadow: unset !important;
    --n-box-shadow-active: unset !important;
    --n-box-shadow-focus: unset !important;
    --n-padding-single: 3px 20px 3px 3px !important;
  }
  :global(.n-base-selection-input_content) {
    color: @active-green;
  }

  :global(.n-base-selection .n-base-selection-label) {
    background-color: @second-green;
    border-radius: 0;
  }
  :global(.n-base-selection .n-base-selection-placeholder) {
    color: @text-color-light;
  }
  :global(.n-base-selection--disabled .n-base-selection-placeholder) {
    color: @common-gray;
  }
  :global(.n-base-selection:not(.n-base-selection--disabled).n-base-selection--active .n-base-selection-label) {
    background-color: @second-green;
  }
  :global(.n-base-selection .n-base-suffix .n-base-suffix__arrow) {
    color: @text-color-light;
  }
  :global(.n-base-selection .n-base-selection-tags) {
    background-color: @second-green;
    border-radius: 0;
    padding: 0 0 0 3px;
    flex-wrap: nowrap;
  }
  :global(.n-base-selection:not(.n-base-selection--disabled).n-base-selection--active .n-base-selection-tags) {
    background-color: @second-green;
    display: flex;
    align-items: center;
  }
  :global(.n-base-selection-tag-wrapper) {
    padding: 0 2px;
  }
  :global(.n-tag) {
    font-size: @font-2s;
    padding: 3px;
    border-radius: @border-radius-small;
  }
}
:global(.n-base-select-menu) {
  border-radius: @border-radius-large;
  :global(.n-base-select-option--pending) {
    color: @black;
  }
  :global(.n-base-select-option--selected) {
    color: @hisense-green;
  }
  :global(.n-base-select-option__content) {
    font-family: 'PingFang SC', sans-serif;
    font-size: @font-2s;
    font-weight: normal;
  }
}

// 为自定义选择器添加父类限定的下拉菜单样式
:global(.custom-select-menu) {
  min-width: 168px;
  max-width: 240px;
  width: max-content;
  // 防止选项少时底部有多余的空白效果
  // min-height: 104px;
  max-height: 200px;
  padding: 0;
}
:global(.custom-select-menu .n-scrollbar) {
  max-height: 200px;
  padding: 8px !important;
}
:global(.custom-select-menu .n-virtual-list) {
  max-height: calc(200px - 16px);
  overflow-x: hidden;
}
:global(.custom-select-menu .n-base-select-option) {
  max-width: 224px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.select {
  font-size: @font-2s;
  background-color: @light-green;
  color: @active-green;
  line-height: 17px;
}

// 多选模式自定义tag样式
:global(.custom-select-tag) {
  display: inline-flex;
  align-items: center;
  background-color: @light-green;
  border-radius: @border-radius-small;
  padding: 0 4px;
  color: @hisense-green;
  font-size: @font-2s;
  max-width: 80px;
  line-height: 14px;
}
:global(.custom-select-tag__content) {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 80px;
}
:global(.custom-select-tag__close) {
  font-size: @font-2s;
  font-weight: bold;
  cursor: pointer;
  margin-left: 4px;
  color: @text-color-light;
}
:global(.custom-select-tag__close:hover) {
  color: @hisense-green;
}
</style>
