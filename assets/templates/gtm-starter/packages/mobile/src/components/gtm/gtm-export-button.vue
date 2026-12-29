<template>
  <!-- 明细导出按钮：放在明细区块标题右侧（gtm-section 的 extra 插槽），图标与顶栏下载图标同一个 -->
  <button
    type="button"
    :class="[$style.btn, (disabled || loading) && $style.disabled]"
    :disabled="disabled || loading"
    :aria-busy="loading"
    aria-label="导出明细"
  >
    <gtm-icon name="download" :size="20" />
  </button>
</template>
<script setup lang="ts">
/*
 * @Description: 移动端明细导出图标按钮：32 点击区域、20px 下载图标；无数据 / 导出中禁用
 */
import GtmIcon from './gtm-icon.vue';
interface Props {
  disabled?: boolean; // 无数据等禁用
  loading?: boolean; // 导出中（防重复点击）
}
withDefaults(defineProps<Props>(), { disabled: false, loading: false });
</script>
<style module lang="less">
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  color: @gtm-text-1;
  cursor: pointer;
  background: transparent;
  border: none;
  border-radius: 50%;

  &:active {
    background: @gtm-fill-2;
  }
}
.disabled {
  color: @gtm-text-4;
  cursor: not-allowed;
}
</style>
