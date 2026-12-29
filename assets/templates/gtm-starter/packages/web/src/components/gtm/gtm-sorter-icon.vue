<template>
  <!-- 表头排序图标（Arco 上下三角）：当前排序方向用品牌色，其余灰色 -->
  <span :class="$style.sorter" aria-hidden="true">
    <icon-caret-up :size="12" :class="[$style.tri, order === 'ascend' && $style.active]" />
    <icon-caret-down :size="12" :class="[$style.tri, $style.down, order === 'descend' && $style.active]" />
  </span>
</template>
<script setup lang="ts">
/*
 * @Description: 表头排序图标（统一表格规范）：Arco 上三角 / 下三角（12px），选中方向使用品牌色
 */
import { IconCaretDown, IconCaretUp } from '@arco-design/web-vue/es/icon';
interface Props {
  order: 'ascend' | 'descend' | false; // 当前排序方向
}
defineProps<Props>();
</script>
<style module lang="less">
.sorter {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  margin-left: 4px;
  vertical-align: middle;
}
.tri {
  display: block;
  color: @gtm-border-3;
}
// 上下三角上下相接，整体高度约 12
.down {
  margin-top: -5px;
}
.active {
  color: @gtm-primary;
}
</style>
