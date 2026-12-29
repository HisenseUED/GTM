<template>
  <!-- 历史对话加载骨架（移植自 ChatBI ConversationSkeleton）：一轮问答占位，结构与真实消息一致，加载完成后位置不跳动 -->
  <div :class="$style.skeleton" role="status" aria-label="加载中" aria-live="polite">
    <!-- 用户提问：右对齐气泡 -->
    <div :class="$style.questionRow">
      <n-skeleton :width="QUESTION_WIDTH" :height="QUESTION_HEIGHT" />
    </div>

    <!-- 回答头部：思考过程标题（已完成 x 秒） -->
    <n-skeleton :width="97" :height="LINE_HEIGHT" round />

    <!-- 回答正文首段 -->
    <div :class="$style.lines">
      <n-skeleton
        v-for="(width, index) in FIRST_PARAGRAPH_LINES"
        :key="index"
        :width="width"
        :height="LINE_HEIGHT"
        round
      />
    </div>

    <!-- 缩进块：右端与正文齐平，打破行宽节奏 -->
    <div :class="$style.indentRow">
      <n-skeleton width="65%" :height="INDENT_BAR_HEIGHT" round />
    </div>

    <!-- 回答正文次段 -->
    <div :class="$style.lines">
      <n-skeleton
        v-for="(width, index) in SECOND_PARAGRAPH_LINES"
        :key="index"
        :width="width"
        :height="LINE_HEIGHT"
        round
      />
    </div>
  </div>
</template>

<script setup lang="ts">
/*
 * @Description: 历史对话加载骨架屏：会话详情接口返回前占位，避免消息区长时间空白
 */
import { NSkeleton } from 'naive-ui';

// 用户提问气泡尺寸（真实单行气泡约 48px 高，占位略矮以减轻视觉重量）
const QUESTION_WIDTH = 160;
const QUESTION_HEIGHT = 40;
// 回答正文行高
const LINE_HEIGHT = 13;
// 缩进块高度（略高于正文行）
const INDENT_BAR_HEIGHT = 15;
// 首段正文行宽梯度
const FIRST_PARAGRAPH_LINES = ['91%', '80%', '37%'];
// 次段正文行宽梯度
const SECOND_PARAGRAPH_LINES = ['91%', '80%', '55%'];
</script>

<style module lang="less">
// 正文行间距
@skeleton-gap: 16px;
// 区块间距（比行间距松，区分层级）
@skeleton-block-gap: 24px;
// 提问气泡圆角，对齐 chat-message-item 的 .userBubble
@question-radius: 10px;

.skeleton {
  display: flex;
  flex-direction: column;
  gap: @skeleton-block-gap;
  width: 100%;
}

.questionRow {
  display: flex;
  justify-content: flex-end;

  // NSkeleton 无 borderRadius 属性，默认直角；用 :global 在本模块类名作用域内补圆角，不会外泄
  :global(.n-skeleton) {
    border-radius: @question-radius;
  }
}

.lines {
  display: flex;
  flex-direction: column;
  gap: @skeleton-gap;
}

.indentRow {
  display: flex;
  justify-content: flex-end;
}
</style>
