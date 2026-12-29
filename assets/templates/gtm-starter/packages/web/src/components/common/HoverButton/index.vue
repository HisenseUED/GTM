<script setup lang="ts">
import { computed } from 'vue';
import type { CSSProperties } from 'vue';
import type { PopoverPlacement } from 'naive-ui';
import { NTooltip } from 'naive-ui';

interface Props {
  tooltip?: string;
  placement?: PopoverPlacement;
  left?: number;
}

interface Emit {
  (e: 'click'): void;
}

const props = withDefaults(defineProps<Props>(), {
  tooltip: '',
  placement: 'bottom',
  left: 0,
});

const emit = defineEmits<Emit>();

const showTooltip = computed(() => Boolean(props.tooltip));

function handleClick() {
  emit('click');
}

// 带条件判断
const tooltipStyle = computed<CSSProperties>(() => {
  const style: CSSProperties = {
    height: '28px',
    padding: '4px 8px',
    display: 'flex',
    alignItems: 'center',
    color: '#fff',
  };
  if (props.left !== undefined && props.left !== null) {
    style.left = `${props.left}px`;
  }
  return style;
});
</script>

<template>
  <!-- tooltip 为空时仅禁用提示而非切换 DOM 分支，保证折叠动画过程中子内容不被重建、过渡连贯 -->
  <div>
    <NTooltip :placement="placement" trigger="hover" :style="tooltipStyle" :disabled="!showTooltip">
      <template #trigger>
        <div @click="handleClick" :class="$style.content">
          <slot />
        </div>
      </template>
      {{ tooltip }}
    </NTooltip>
  </div>
</template>
<style module lang="less">
.content {
  cursor: pointer;
}
</style>
