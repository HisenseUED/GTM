<template>
  <div class="scroll-to-bottom">
    <div :class="['arrow', !isReplying && 'arrow-bordered']" @click="handleScrollToBottom">
      <img :src="downIcon" class="arrow-icon" alt="回到底部" />
    </div>
    <SvgImg v-show="isReplying" name="ico-loading" class="loadingImg" @click="handleScrollToBottom" :size="40" />
  </div>
</template>

<script setup lang="ts">
import downIcon from '@/assets/gtm/down.png';

defineProps({
  // 是否正在流式接收中
  isReplying: {
    type: Boolean,
    default: false,
  },
});

const emits = defineEmits(['scroll-to-bottom']);

// 点击滚动到底部
const handleScrollToBottom = () => {
  emits('scroll-to-bottom');
};
</script>

<style scoped>
.scroll-to-bottom {
  position: absolute;
  width: 40px;
  height: 40px;
  left: 50%;
  transform: translateX(-50%);
  bottom: 100%;
  margin-bottom: var(--back-to-bottom-gap, 8px);
  z-index: 5;
  display: flex;
  pointer-events: auto;
}
.loadingImg {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 4;
  animation: rotate 1s linear infinite;
}
@keyframes rotate {
  100% {
    transform: rotate(360deg);
  }
}
.arrow {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  z-index: 3;
  background: #fff;
  border: 1px solid transparent;
  /* 设计稿 shadow/popover 双层阴影，透明度 0.05 */
  box-shadow:
    0 4px 6px -4px rgba(0, 0, 0, 0.05),
    0 10px 15px -3px rgba(0, 0, 0, 0.05);
  transition: box-shadow 0.2s;
}
/* 悬浮：阴影透明度 10% */
.arrow:hover {
  box-shadow:
    0 4px 6px -4px rgba(0, 0, 0, 0.1),
    0 10px 15px -3px rgba(0, 0, 0, 0.1);
}
/* 向下箭头：60×60 的 3 倍图，按 20×20 显示 */
.arrow-icon {
  display: block;
  width: 20px;
  height: 20px;
}
.arrow-bordered {
  /* 设计稿 Line/color-border-2 */
  border-color: #e5e6eb;
}
</style>
