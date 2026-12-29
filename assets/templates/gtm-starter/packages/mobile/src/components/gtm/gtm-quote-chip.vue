<template>
  <!-- 引用胶囊（同步自智能投放助手）：引号图标 + 单行省略文字，可带 ✕ 删除；内嵌在输入框首行或用户消息气泡首行 -->
  <span :class="[$style.chip, tone === 'bubble' && $style.bubble]" :title="text">
    <icon-quote :size="14" :class="$style.icon" />
    <span :class="$style.text">{{ text }}</span>
    <button v-if="removable" type="button" :class="$style.remove" aria-label="删除引用" @click.stop="emit('remove')">
      <icon-close :size="12" />
    </button>
  </span>
</template>
<script setup lang="ts">
/*
 * @Description: 移动端引用胶囊（同 PC）：引用的 AI 回复文本（输入框内可删除；用户消息气泡内为深青底只读）
 */
import { IconClose, IconQuote } from '@arco-design/web-vue/es/icon';
interface Props {
  text: string; // 被引用文本（换行压成空格显示）
  removable?: boolean; // 是否可删除
  tone?: 'default' | 'bubble'; // 底色：默认灰底 / 用户气泡内的深青底
}
withDefaults(defineProps<Props>(), { removable: false, tone: 'default' });
const emit = defineEmits<{ (e: 'remove'): void }>();
</script>
<style module lang="less">
.chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  max-width: 200px;
  height: 24px;
  padding: 0 10px 0 8px;
  color: @gtm-text-2;
  vertical-align: middle;
  background: @gtm-fill-2;
  border-radius: 12px;
}
// 用户消息气泡内：比气泡底色更深的青绿
.bubble {
  height: 22px;
  margin-right: 6px;
  background: rgba(34, 187, 179, 0.16);
}
.icon {
  flex-shrink: 0;
}
.text {
  min-width: 0;
  overflow: hidden;
  font-size: @gtm-font-14;
  line-height: 22px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.remove {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  padding: 0;
  margin-right: -4px;
  color: @gtm-text-3;
  cursor: pointer;
  background: none;
  border: none;
  border-radius: 50%;
  &:hover {
    color: @gtm-text-1;
    background: @gtm-fill-3;
  }
}
</style>
