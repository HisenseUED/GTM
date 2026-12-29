<template>
  <!-- 管理重点产品（Figma 132:42428）：通栏线框按钮，高 36 / 圆角 18 / 0.5px 描边 / 14px，品牌色（与筛选面板「添加筛选」按钮同规格） -->
  <button type="button" :class="$style.btn" @click="emit('click')">管理重点产品</button>
</template>
<script setup lang="ts">
/*
 * @Description: 管理重点产品按钮：每日重点工作「重点产品销额·销量·均价」卡片与重点产品表现页共用
 */
const emit = defineEmits<{ (e: 'click'): void }>();
</script>
<style module lang="less">
.btn {
  box-sizing: border-box;
  width: 100%;
  height: 36px;
  padding: 0 12px;
  font-size: @gtm-font-14;
  font-weight: 400;
  line-height: 20px;
  color: @gtm-primary-5;
  background: transparent;
  border: 0.5px solid @gtm-primary-5;
  border-radius: 18px;
  &:active {
    background: @gtm-primary-bg-10;
  }
}
</style>
