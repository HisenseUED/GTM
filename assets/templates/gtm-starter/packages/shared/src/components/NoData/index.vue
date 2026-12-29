<template>
  <div class="no-data-content">
    <SvgImg name="ico-no-data" :size="size" />
    <div class="no-text">{{ text }}</div>
  </div>
</template>
<script lang="ts" setup>
const props = defineProps({
  size: {
    type: Number,
    default: 80,
  },
  text: {
    type: String,
    default: '暂无数据',
  },
});
</script>
<style lang="less" scoped>
.no-data-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  // position: absolute;
  // top:50%;
  // left:50%;
  // transform: translateX(-50%) translateY(-50%);
  .no-text {
    margin-top: 10px;
    font-size: 14px;
    color: @common-gray;
  }
}
</style>
