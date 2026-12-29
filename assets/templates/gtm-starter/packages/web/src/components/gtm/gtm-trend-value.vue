<template>
  <span :class="[$style.value, trendClass, bold && $style.bold]">{{ text }}</span>
</template>

<script setup lang="ts">
/*
 * @Description: 涨跌着色数值：上升（正数）红色、下降（负数）蓝色、不升不降（0 / 空值）默认黑色
 */
import { computed, useCssModule } from 'vue';

interface Props {
  value: number | null | undefined; // 用于判断涨跌的数值
  text: string; // 展示文案（已格式化）
  bold?: boolean; // 是否加粗（如超出阈值）
}

const props = withDefaults(defineProps<Props>(), { bold: false });

const style = useCssModule();

// 涨跌样式：正数红、负数蓝、0 或空值默认色
const trendClass = computed(() => {
  if (!props.value) {
    return '';
  }
  return props.value > 0 ? style.up : style.down;
});
</script>

<style module lang="less">
// 不升不降：默认文字色 #1D2129
.value {
  color: @gtm-text-1;
}

// 上升：红色 #F53F3F
.up {
  color: @gtm-danger;
}

// 下降：蓝色 #165DFF
.down {
  color: @gtm-link;
}

.bold {
  font-weight: 600;
}
</style>
