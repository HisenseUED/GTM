<template>
  <!-- 用户消息：浅青气泡，超过 8 行折叠，下方右对齐发送时间 -->
  <div :class="$style.userRow">
    <!-- 随问题发送的文件 -->
    <div v-if="attachments?.length" :class="$style.userFiles">
      <div v-for="file in attachments" :key="file.id" :class="$style.userFile">
        <img v-if="file.kind === 'image' && file.url" :src="file.url" :alt="file.name" :class="$style.userImg" />
        <span v-else :class="$style.userFileIcon"><icon-file :size="20" /></span>
        <span :class="$style.userFileInfo">
          <span :class="$style.userFileName">{{ file.name }}</span>
          <span :class="$style.userFileMeta">{{ file.typeLabel }} · {{ file.sizeLabel }}</span>
        </span>
      </div>
    </div>
    <div
      :class="$style.userBubble"
      @touchstart.passive="startLongPress"
      @touchend="cancelLongPress"
      @touchmove="cancelLongPress"
      @touchcancel="cancelLongPress"
    >
      <!-- 引用：胶囊内嵌在气泡首行，后面接着问题文字 -->
      <p ref="textRef" :class="[$style.userText, !expanded && $style.userTextClamp]">
        <gtm-quote-chip v-if="parsed.quote" :text="quoteInline" tone="bubble" />{{ parsed.body }}
      </p>
      <!-- 展开 / 收起 -->
      <button
        v-if="overflow"
        type="button"
        :class="$style.userToggle"
        :aria-expanded="expanded"
        @click="expanded = !expanded"
      >
        {{ expanded ? '收起' : '展开' }}
      </button>
    </div>
    <!-- 复制按钮（PRD 5.1.3.14）+ 发送时间；长按气泡同样复制 -->
    <div :class="$style.userMeta">
      <button type="button" :class="$style.copyBtn" aria-label="复制问题" @click="copyQuestion">
        <icon-copy :size="14" />
      </button>
      <span v-if="timeText" :class="$style.userTime">{{ timeText }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
/*
 * @Description: 移动端用户消息气泡（Figma user-message），内容超过 8 行折叠，与 Web 端保持一致
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { showToast } from 'vant';
import { IconCopy, IconFile } from '@arco-design/web-vue/es/icon';
import { GTM_TIPS } from '@chatbi/shared/constants/gtm';
import { copyToClip } from '@chatbi/shared/utils/copy';
import { splitQuote } from '@chatbi/shared/utils/gtm-data/quote';
import GtmQuoteChip from '@/components/gtm/gtm-quote-chip.vue';
import type { IGtmFileBrief } from '@chatbi/shared/types/gtm-files';

interface Props {
  text: string; // 消息内容
  timeText?: string; // 发送时间文案
  attachments?: IGtmFileBrief[]; // 随消息发送的文件
}

const props = withDefaults(defineProps<Props>(), {
  timeText: '',
});

// 文本节点（用于判断是否超过折叠行数）
const textRef = ref<HTMLElement | null>(null);
// 是否超出折叠行数
const overflow = ref(false);
// 是否已展开
const expanded = ref(false);

// 拆出引用与正文
const parsed = computed(() => splitQuote(props.text));
// 引用胶囊展示文本（换行压成空格）
const quoteInline = computed(() => parsed.value.quote.replace(/\s+/g, ' ').trim());
// 长按气泡复制（500ms）
const LONG_PRESS_MS = 500;
let pressTimer: ReturnType<typeof setTimeout> | undefined;
/**
 * 开始长按计时
 */
function startLongPress(): void {
  cancelLongPress();
  pressTimer = setTimeout(copyQuestion, LONG_PRESS_MS);
}
/**
 * 取消长按计时
 */
function cancelLongPress(): void {
  clearTimeout(pressTimer);
}
onBeforeUnmount(cancelLongPress);
/**
 * 复制提问正文（含引用时只复制正文）
 * @returns {Promise<void>} 完成
 */
async function copyQuestion(): Promise<void> {
  try {
    await copyToClip(parsed.value.body);
    showToast({ message: GTM_TIPS.copySuccess, duration: 2000 });
  } catch (error) {
    showToast(GTM_TIPS.copyFailed);
  }
}
// 文本变化后重新判断是否需要折叠
watch(
  () => parsed.value.body,
  () => nextTick(checkOverflow),
);

onMounted(() => {
  checkOverflow();
});

/**
 * 判断折叠状态下文本是否被截断
 */
function checkOverflow(): void {
  const el = textRef.value;
  if (!el || expanded.value) {
    return;
  }
  overflow.value = el.scrollHeight > el.clientHeight + 1;
}
</script>

<style module lang="less">
// 用户消息折叠行数
@user-clamp: 8;

// 右对齐，气泡下方为发送时间，与回答间距 32
.userRow {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  margin-bottom: 32px;
}

// 气泡：浅青底（#009689 10%）/ 内边距 12 16 / 圆角 10
.userBubble {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  box-sizing: border-box;
  max-width: 100%;
  padding: 12px 16px;
  background: rgba(0, 150, 137, 0.1);
  border-radius: 10px;
}

.userFiles {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  justify-content: flex-end;
  margin-bottom: 6px;
}
.userFile {
  display: flex;
  gap: 10px;
  align-items: center;
  width: 240px;
  max-width: 100%;
  padding: 10px 12px;
  background: @gtm-white;
  border: 1px solid rgba(0, 0, 0, 0.08);
  border-radius: 12px;
}
.userImg {
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  object-fit: cover;
  border-radius: 8px;
}
.userFileIcon {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  color: @gtm-text-2;
  background: @gtm-fill-2;
  border-radius: 8px;
}
.userFileInfo {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.userFileName {
  overflow: hidden;
  font-size: 14px;
  font-weight: 500;
  color: @gtm-text-1;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.userFileMeta {
  font-size: 12px;
  color: @gtm-text-3;
}
.userText {
  margin: 0;
  font-size: 15px;
  line-height: 24px;
  white-space: pre-wrap;
  word-break: break-word;
  color: @gtm-chat-text;
}

// 折叠：超过 8 行显示省略号
.userTextClamp {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: @user-clamp;
}

.userToggle {
  padding: 0;
  font-size: 15px;
  line-height: 24px;
  color: @gtm-chat-accent;
  background: transparent;
  border: none;
  cursor: pointer;
}

.userMeta {
  display: flex;
  align-items: center;
  gap: 6px;
}
.copyBtn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  color: @gtm-chat-text-weak;
  background: none;
  border: none;
}
// 发送时间：14px / 行高 28 / #A1A1A1
.userTime {
  font-size: @gtm-font-14;
  line-height: 28px;
  color: @gtm-chat-text-weak;
}
</style>
