<script setup lang="ts">
/**
 * MobileBackToBottom - 移动端置底按钮 UI 组件
 *
 * 纯展示组件，与 Web 端 BackToBottom.vue 逻辑一致（居中、ico-back、ico-loading），
 * 样式使用 @mobile-* 变量 + CSS module 隔离。
 *
 * 注意：类名统一含 backToBottom 前缀以命中 postcss-pxtorem 的 selectorBlackList，
 * 保证圆圈 40px / 间距 8px 不随屏宽 rem 缩放，与内联 24px 图标及 Web 端问答对观感一致。
 *
 * 向下箭头与 Web 端一致（down.png，20px 细线箭头，白底描边圆 + 轻阴影）。
 */
import downIcon from '@/assets/gtm/down.png';
defineProps<{
  /** 是否正在流式接收中（显示 loading 旋转动画） */
  isReplying: boolean;
}>();

const emit = defineEmits<{
  (e: 'scroll-to-bottom'): void;
}>();

function handleClick(): void {
  emit('scroll-to-bottom');
}
</script>

<template>
  <div :class="$style.backToBottom">
    <div
      :class="[
        $style.backToBottomArrow,
        { [$style.backToBottomArrowBordered]: !isReplying, [$style.backToBottomArrowLoading]: isReplying },
      ]"
      @click="handleClick"
    >
      <!-- 转圈用真实元素而非伪元素，规避 iOS WebKit 伪元素动画在显隐切换后不重启的缺陷 -->
      <span v-if="isReplying" :class="$style.backToBottomSpinner" />
      <img :src="downIcon" :class="$style.backToBottomIcon" alt="回到底部" />
    </div>
  </div>
</template>

<style module lang="less">
.backToBottom {
  position: absolute;
  width: 40px;
  height: 40px;
  left: 50%;
  transform: translateX(-50%);
  bottom: 100%;
  margin-bottom: 8px;
  z-index: 5;
  display: flex;
  pointer-events: auto;
}

.backToBottomArrow {
  position: relative;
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
  box-sizing: border-box;
  // 与 Web 端一致的轻阴影
  box-shadow:
    0 4px 6px -4px rgba(0, 0, 0, 0.05),
    0 10px 15px -3px rgba(0, 0, 0, 0.05);
}
.backToBottomIcon {
  display: block;
  width: 20px;
  height: 20px;
}

.backToBottomArrowBordered {
  border-color: #e5e6eb;
}

.backToBottomArrowLoading {
  border-color: transparent;
}

.backToBottomSpinner {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  border-radius: 50%;
  border: 2px solid @mobile-border-color;
  border-top-color: @mobile-primary-color;
  animation: spin 1s linear infinite;
  box-sizing: border-box;
}

@keyframes spin {
  100% {
    transform: rotate(360deg);
  }
}
</style>
