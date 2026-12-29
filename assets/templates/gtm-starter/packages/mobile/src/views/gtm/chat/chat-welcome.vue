<template>
  <div :class="$style.welcome">
    <!-- 标题区（Figma 移动端/标题）：Logo + 欢迎语切图，间距 16 / 内边距 16 8 -->
    <header :class="$style.head">
      <img :src="logoUrl" alt="GTM竞价策略助手" :class="$style.logo" />
      <!-- 欢迎语：使用设计稿切图，文字内容保留在 alt 中 -->
      <h1 :class="$style.title">
        <img :src="titleUrl" :alt="CHAT_WELCOME" :class="$style.titleImg" />
      </h1>
    </header>
    <!-- 猜你想问（Figma 移动端-新对话） -->
    <section :class="$style.recommend">
      <span :class="$style.label">猜你想问</span>
      <button
        v-for="question in questions"
        :key="question"
        type="button"
        :class="$style.question"
        :disabled="!!pending"
        @click="handleClick(question)"
      >
        <span :class="$style.text">{{ question }}</span>
        <van-loading v-if="pending === question" size="14" />
        <img v-else :src="guidanceIcon" alt="" :class="$style.send" />
      </button>
      <!-- 换一换：位于推荐问题列表左下方 -->
      <div v-if="canRefresh" :class="$style.refreshRow">
        <button type="button" :class="$style.refresh" aria-label="换一批" @click="emit('refresh')">
          <icon-refresh :size="14" />
          <span>换一批</span>
        </button>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
/*
 * @Description: 移动端新对话欢迎态：Logo + 欢迎语 + 猜你想问（点击即发送，防连点）
 */
import { ref } from 'vue';
import { IconRefresh } from '@arco-design/web-vue/es/icon';
import { CHAT_WELCOME } from '@chatbi/shared/constants/gtm';
import guidanceIcon from '@/assets/guidance.png';
import logoUrl from '@/assets/gtm-logo.png';
import titleUrl from '@/assets/gtm/mainTitle.svg';

interface Props {
  questions: string[]; // 推荐问题
  canRefresh?: boolean; // 是否显示换一换
}
defineProps<Props>();
const emit = defineEmits<{
  (e: 'ask', question: string): void;
  (e: 'refresh'): void;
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
// Figma 50:14714 移动端-新对话：内容区上内边距 48，标题区与猜你想问间距 24
.welcome {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 24px;
  padding-top: 48px;
}

// 标题区（Figma 移动端/标题）：纵向居中 / 间距 16 / 内边距 16 8
.head {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 16px;
  max-width: 100%;
  padding: 16px 8px;
}

// Logo：56×56
.logo {
  display: block;
  width: 56px;
  height: 56px;
}

// 标题切图：原尺寸 305.38×22.85，窄屏下等比缩小
.title {
  display: flex;
  justify-content: center;
  max-width: 100%;
  margin: 0;
}

.titleImg {
  display: block;
  max-width: 100%;
  height: auto;
}

.recommend {
  display: flex;
  flex-direction: column;
  width: 100%;
}

// 换一换所在行：左对齐，与推荐问题文字左缘一致（问题内边距 12）
.refreshRow {
  display: flex;
  align-items: flex-start;
  // 行高与按钮一致（32）；与上方问题的 12 间距用外边距
  height: 32px;
  padding: 0 12px;
  margin-top: 12px;
}
// 换一换：圆形描边图标按钮
.refresh {
  display: inline-flex;
  gap: 4px;
  align-items: center;
  justify-content: center;
  height: 32px;
  padding: 0 14px;
  font-size: @gtm-font-14;
  line-height: 22px;
  color: @gtm-text-2;
  background: @gtm-white;
  border: 1px solid @gtm-border-2;
  border-radius: 16px;
  &:active {
    background: @gtm-fill-2;
  }
}
.label {
  padding: 0 12px;
  font-size: @gtm-font-14;
  line-height: 22px;
  color: @gtm-text-3;
}

// 推荐问题：无底色无边框，左文右发送图标（按下时灰底）
.question {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 8px 12px;
  text-align: left;
  font-size: @gtm-font-14;
  line-height: 20px;
  color: @gtm-text-1;
  background: transparent;
  border: none;
  border-radius: 10px;

  &:active:not(:disabled) {
    background: @gtm-fill-2;
  }

  &:disabled {
    opacity: 0.6;
  }
}

.text {
  flex: 1;
  min-width: 0;
}

.send {
  flex-shrink: 0;
  width: 16px;
  height: 16px;
}
</style>
