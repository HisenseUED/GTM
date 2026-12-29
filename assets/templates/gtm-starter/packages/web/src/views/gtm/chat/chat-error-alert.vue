<template>
  <!-- 回答失败提示条（Figma 216:30311）：贴在输入框上方，下沿被输入框盖住 -->
  <div :class="$style.alert" role="alert">
    <div :class="$style.main">
      <svg :class="$style.icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path
          d="M8.56 3.22 1.98 14.6A1.67 1.67 0 0 0 3.42 17.1h13.16a1.67 1.67 0 0 0 1.44-2.5L11.44 3.22a1.67 1.67 0 0 0-2.88 0Z"
          stroke="currentColor"
          stroke-width="1.6"
          stroke-linejoin="round"
        />
        <path d="M10 7.5v3.33M10 14.17h.01" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
      </svg>
      <div :class="$style.texts">
        <span :class="$style.title">{{ error.message }}</span>
        <!-- 错误代码 / Trace ID：超出一行省略，悬停显示完整内容 -->
        <span v-if="error.detail" :class="$style.desc" :title="error.detail">{{ error.detail }}</span>
      </div>
    </div>
    <div :class="$style.actions">
      <button type="button" :class="[$style.btn, $style.cancel]" @click="emit('cancel')">取消</button>
      <button
        type="button"
        :class="[$style.btn, $style.retry]"
        :disabled="retrying"
        @click="emit('primary')"
      >
        {{ retrying ? '重试中' : GTM_ERROR_ACTION_TEXT[error.action || 'retry'] }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
/*
 * @Description: 回答失败提示条：标题 + 错误代码 / Trace ID，取消关闭提示，重试重新提交原问题
 */
import { GTM_ERROR_ACTION_TEXT } from '@chatbi/shared/constants/gtm-errors';
import type { IChatErrorInfo } from '@chatbi/shared/composables/gtm/use-gtm-qa-chat';

interface Props {
  error: IChatErrorInfo; // 异常信息
  retrying: boolean; // 重试中（防重复点击）
}

defineProps<Props>();
const emit = defineEmits<{
  (e: 'cancel'): void;
  (e: 'primary'): void;
}>();
</script>

<style module lang="less">
// 配色（Figma）
@alert-bg: @gtm-warning-bg;
@alert-border: rgba(0, 0, 0, 0.08);
@alert-icon: @gtm-warning;
@alert-title: @gtm-chat-text;
@alert-desc: @gtm-chat-text-muted;
@alert-btn-dark: @gtm-text-1;
// 被输入框盖住的高度（输入框胶囊半高）
@alert-overlap: 24px;

.alert {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  box-sizing: border-box;
  margin-bottom: -@alert-overlap;
  padding: 12px 14px (12px + @alert-overlap);
  background: @alert-bg;
  border: 1px solid @alert-border;
  border-radius: 10px 10px 0 0;
}

.main {
  display: flex;
  flex: 1;
  gap: 8px;
  min-width: 0;
}

.icon {
  flex-shrink: 0;
  width: 20px;
  height: 20px;
  margin-top: 2px;
  color: @alert-icon;
}

.texts {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

// 标题：15px / 中粗 / 行高 24
.title {
  font-size: 15px;
  font-weight: 500;
  line-height: 24px;
  color: @alert-title;
}

// 错误代码：14px / 行高 20 / 单行省略
.desc {
  overflow: hidden;
  font-size: @gtm-font-14;
  line-height: 20px;
  color: @alert-desc;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.actions {
  display: flex;
  flex-shrink: 0;
  gap: 8px;
}

// 按钮：内边距 0 10 / 圆角 10 / 14px 中粗
.btn {
  height: 28px;
  padding: 0 10px;
  font-size: @gtm-font-14;
  font-weight: 500;
  line-height: 20px;
  border: none;
  border-radius: 10px;
  cursor: pointer;
  transition: background-color 0.2s, opacity 0.2s;
}

.cancel {
  color: @alert-title;
  background: transparent;

  &:hover {
    background: rgba(0, 0, 0, 0.04);
  }
}

.retry {
  color: @gtm-white;
  background: @alert-btn-dark;

  &:hover:not(:disabled) {
    opacity: 0.85;
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }
}
</style>
