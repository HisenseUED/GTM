<script setup lang="ts">
/**
 * MobileCollapsibleProcess - 移动端可折叠思考过程组件（对齐数字化门店问答的思考方式）
 *
 * 与 Web 端 CollapsibleProcess 共享逻辑（useCollapsibleProcess），视觉层独立：
 * 整行折叠条，思考中浅青渐变底 + 旋转探索图标 + 三点动画，已完成灰底 + 成功图标；默认收起，回复结束自动收起。
 */
import { toRef } from 'vue';
import { useCollapsibleProcess } from '@chatbi/shared/composables/useCollapsibleProcess';
const props = defineProps<{
  title: string;
  /** 本轮回复是否进行中（思考中样式） */
  thinking?: boolean;
  /** 本轮回复是否已结束；不传时退化为「思考结束即回复结束」 */
  finished?: boolean;
}>();
const { expanded, opacityArr, handleClick } = useCollapsibleProcess(
  toRef(props, 'thinking'),
  undefined,
  toRef(props, 'finished'),
);
</script>
<template>
  <div :class="$style.wrap">
    <div :class="[$style.card, thinking && $style.cardThinking]">
      <div :class="$style.header" @click="handleClick">
        <SvgImg v-if="thinking" name="explore" :class="[$style.icon, $style.spin]" :size="16" />
        <SvgImg v-else name="ico-success" :class="$style.icon" :size="16" />
        <span :class="[$style.title, thinking && $style.titleThinking]">{{ title }}</span>
        <!-- 思考中动画：三个点循环渐变 -->
        <span
          v-show="thinking"
          v-for="(item, idx) in opacityArr"
          :key="idx"
          :class="$style.dot"
          :style="{ opacity: item }"
        />
        <SvgImg
          v-if="$slots.default"
          name="ico-thinking-up"
          :class="[$style.arrow, { [$style.arrowDown]: !expanded }]"
          :size="12"
        />
      </div>
      <div v-show="expanded && $slots.default" :class="$style.content">
        <div :class="$style.contentInner">
          <slot />
        </div>
      </div>
    </div>
  </div>
</template>
<style module lang="less">
// 配色取自数字化门店问答的思考折叠条
@process-border: #e5e6eb;
@process-bg: #f7f8fa;
@process-thinking-from: #f0fdfa;
@process-primary: #00aaa6;
@process-text-3: #86909c;
.wrap {
  width: 100%;
  max-width: 100%;
}
.card {
  overflow: hidden;
  background: @process-bg;
  border: 0.5px solid @process-border;
  border-radius: 8px;
}
// 思考中：浅青 → 浅灰渐变底
.cardThinking {
  background: linear-gradient(to right, @process-thinking-from, @process-bg);
}
.header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  user-select: none;
}
.icon {
  display: block;
  flex: none;
}
.spin {
  animation: process-spin 1s linear infinite;
}
.title {
  font-size: 13px;
  font-weight: 500;
  line-height: 20px;
  color: @process-text-3;
}
.titleThinking {
  color: @process-primary;
}
.dot {
  display: inline-block;
  width: 4px;
  height: 4px;
  margin: 0 2px;
  background: @process-primary;
  border-radius: 50%;
}
// 展开：向上箭头；收起：旋转 180° 朝下，靠右
.arrow {
  display: block;
  flex: none;
  margin-left: auto;
  color: @process-text-3;
  transition: transform 0.2s;
}
.arrowDown {
  transform: rotate(180deg);
}
.content {
  border-top: 0.5px solid @process-border;
}
.contentInner {
  padding: 8px 12px 12px;
}
@keyframes process-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
