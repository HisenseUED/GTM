<template>
  <div
    :class="[$style.tagItem, { [$style.activeItem]: isActive, [$style.disabledItem]: disabled }]"
    @click="handleClick"
  >
    <slot name="prefix"></slot>
    <span v-if="showLabel" :class="$style.label">{{ label }}</span>
    <slot name="active-content"></slot>
    <span v-if="closeable && isActive" :class="$style.closeIcon" @click.stop="handleClose">×</span>
  </div>
</template>

<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    label?: string;
    value: string;
    isActive?: boolean;
    options?: { label: string; value: string }[];
    showLabel?: boolean;
    disabled?: boolean;
    closeable?: boolean;
  }>(),
  {
    showLabel: true,
    disabled: false,
    closeable: true,
  },
);

const emit = defineEmits<{
  (e: 'select', value: Object): void;
  (e: 'close', value: string): void;
}>();

const handleClick = (event: MouseEvent) => {
  // 如果禁用，不触发点击事件
  if (props.disabled) {
    return;
  }
  // 阻止事件冒泡，防止触发v-click-outside指令
  event.stopPropagation();
  if (props.isActive) {
    return;
  }
  const data = {
    label: props.label,
    value: props.value,
  };
  emit('select', data);
};

const handleClose = (event: MouseEvent) => {
  // 阻止事件冒泡，防止触发v-click-outside指令
  event.stopPropagation();
  emit('close', props.value);
};
</script>

<style lang="less" module>
.tagItem {
  position: relative;
  height: 24px;
  padding: 3.5px 8px;
  border-radius: 4px;
  background: @common-background-color;
  cursor: pointer;
  transition: all 0.2s;
  font-size: 12px;
  white-space: nowrap;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  width: fit-content;
  .label {
    line-height: 17px;
  }
  &:hover {
    background: @light-green;
    color: @active-green;
  }
}

.activeItem {
  background: @light-green;
  color: @active-green;
}

.disabledItem {
  background: #f5f5f5;
  color: @common-gray;
  cursor: not-allowed;
  pointer-events: none;
}

.closeIcon {
  font-size: 12px;
  font-weight: bold;
  cursor: pointer;
  margin-left: 4px;
  z-index: 10;
  position: relative;
  color: @text-color-light;
  &:hover {
    color: @hisense-green;
  }
}
</style>
