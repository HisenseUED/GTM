<template>
  <!-- 统一多选框：18 方框，未选浅灰描边，已选品牌色底 + 白勾；仅展示，点击由外层行处理 -->
  <span :class="[$style.box, checked && $style.checked]" role="checkbox" :aria-checked="checked">
    <van-icon v-if="checked" name="success" size="12" />
  </span>
</template>
<script setup lang="ts">
/*
 * @Description: GTM 移动端统一多选框（管理重点产品、文件库附件选择共用）
 */
interface Props {
  checked: boolean; // 是否选中
}
defineProps<Props>();
</script>
<style module lang="less">
.box {
  display: flex;
  flex-shrink: 0;
  justify-content: center;
  align-items: center;
  width: 18px;
  height: 18px;
  color: @gtm-white;
  border: 1px solid @gtm-border-3;
  border-radius: 4px;
}
.checked {
  background: @gtm-primary;
  border-color: @gtm-primary;
}
</style>
