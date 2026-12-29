<template>
  <!-- 推荐问题列表（Figma 13:2192 推荐问题_单问题）：欢迎态横排居中，回答下方竖排左对齐 -->
  <div :class="[$style.list, direction === 'column' && $style.column]" role="list" aria-label="推荐问题">
    <button
      v-for="question in questions"
      :key="question"
      type="button"
      role="listitem"
      :class="$style.question"
      :disabled="!!pending"
      @click="handleClick(question)"
    >
      <n-spin v-if="pending === question" :size="14" />
      <img v-else :src="searchAiIcon" alt="" :class="$style.icon" />
      {{ question }}
    </button>
    <!-- 末尾附加内容（如换一换按钮）：与问题同一流式排列，窄屏换行时跟随最后一个问题 -->
    <slot />
  </div>
</template>

<script setup lang="ts">
/*
 * @Description: 推荐问题列表：点击即发送，发送中显示加载并禁止连点
 */
import { ref } from 'vue';
import { NSpin } from 'naive-ui';
import searchAiIcon from '@/assets/gtm/search-ai.png';

interface Props {
  questions: string[]; // 推荐问题
  direction?: 'row' | 'column'; // 排列方向：row 横排居中，column 竖排左对齐
}

withDefaults(defineProps<Props>(), {
  direction: 'row',
});
const emit = defineEmits<{
  (e: 'ask', question: string): void;
}>();

// 防连点：正在提交的问题
const pending = ref('');

/**
 * 点击推荐问题
 * @param {string} question 问题
 */
function handleClick(question: string): void {
  if (pending.value) {
    return;
  }
  pending.value = question;
  emit('ask', question);
}
</script>

<style module lang="less">
.list {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px;
}

// 回答下方：竖排、按内容宽度左对齐，间距 12
.column {
  flex-direction: column;
  flex-wrap: nowrap;
  align-items: flex-start;
  justify-content: flex-start;
}

// 单问题：内边距 8 16 / 白底 / 1px border-2 / 圆角 10 / 14px #1D2129
.question {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 8px 16px;
  font-size: @gtm-font-14;
  line-height: 20px;
  color: @gtm-text-1;
  text-align: left;
  background: @gtm-white;
  border: 1px solid @gtm-border-2;
  border-radius: 10px;
  cursor: pointer;

  // 悬停（Figma）：底色 fill-1，描边与文字不变
  &:hover:not(:disabled) {
    background: @gtm-fill-1;
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }
}

.icon {
  flex-shrink: 0;
  width: 16px;
  height: 16px;
}
</style>
