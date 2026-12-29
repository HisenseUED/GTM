<template>
  <!-- 用户消息（Figma 70:31219 user-message）：浅青气泡，超过 8 行折叠，下方右对齐发送时间 -->
  <div v-if="message.inversion" :id="anchorId" :class="$style.userRow">
    <!-- 随问题发送的文件 -->
    <div v-if="message.attachments?.length" :class="$style.userFiles">
      <div v-for="file in message.attachments" :key="file.id" :class="$style.userFile">
        <img v-if="file.kind === 'image' && file.url" :src="file.url" :alt="file.name" :class="$style.userImg" />
        <span v-else :class="$style.userFileIcon"><icon-file :size="20" /></span>
        <span :class="$style.userFileInfo">
          <span :class="$style.userFileName" :title="file.name">{{ file.name }}</span>
          <span :class="$style.userFileMeta">{{ file.typeLabel }} · {{ file.sizeLabel }}</span>
        </span>
      </div>
    </div>
    <div :class="$style.userBubble">
      <!-- 引用：胶囊内嵌在气泡首行，后面接着问题文字 -->
      <p ref="userTextRef" :class="[$style.userText, !userExpanded && $style.userTextClamp]">
        <gtm-quote-chip v-if="userQuote.quote" :text="quoteInline" tone="bubble" />{{ userQuote.body }}
      </p>
      <button
        v-if="userOverflow"
        type="button"
        :class="$style.userToggle"
        :aria-expanded="userExpanded"
        @click="userExpanded = !userExpanded"
      >
        {{ userExpanded ? '收起' : '展开' }}
      </button>
    </div>
    <!-- 发送时间 + 复制按钮（悬浮整行出现，PRD 5.1.3.14） -->
    <div :class="$style.userMeta">
      <n-tooltip placement="top">
        <template #trigger>
          <button type="button" :class="$style.copyBtn" aria-label="复制问题" @click="copyQuestion">
            <icon-copy :size="15" />
          </button>
        </template>
        复制
      </n-tooltip>
      <span v-if="userTime" :class="$style.userTime">{{ userTime }}</span>
    </div>
  </div>

  <!-- AI 回答 -->
  <article v-else ref="answerRef" :class="$style.answer" :aria-busy="replying" @mouseup="handleAnswerMouseUp">
    <!-- 引用：拉选回答文字后，在选区上方浮出「引用」胶囊 -->
    <button
      v-if="quoteBtn.visible"
      type="button"
      :class="$style.quoteBtn"
      :style="{ top: `${quoteBtn.top}px`, left: `${quoteBtn.left}px` }"
      @mousedown.prevent
      @click="handleQuote"
    >
      <icon-quote :size="14" />
      <span>引用</span>
    </button>
    <!-- 模糊指标澄清卡 -->
    <clarify-card
      v-if="message.clarify"
      :card="message.clarify.card"
      :state="message.clarify.state"
      :label="message.clarify.label"
      @resolve="emit('resolve-clarify', $event)"
    />
    <!-- 错误态：对话中只保留用户消息，不生成回复；报错条显示在输入框上方（对齐智能投放助手 7.2.9） -->
    <template v-else-if="message.error && error" />
    <!-- 正常回答：复用 ChatBI LangGraph 渲染（思考过程 / 子智能体 / 正文 / 操作栏 / 猜你想问） -->
    <template v-else>
      <answer-lang-graph
        :processed-messages="message.processedMessages || []"
        :interrupt="message.interrupt"
        :action-requests-map="message.actionRequestsMap"
        :review-configs-map="message.reviewConfigsMap"
        :loading="message.loading"
        :uuid="sessionId"
        content-type=""
        :request-id="message.requestId"
        :is-like="message.isLike || ''"
        :guess-questions="[]"
        :elapsed-seconds="message.elapsedSeconds"
        :create-date="message.createDate"
        :is-replying-override="replying"
        :disable-scroll-anchor="true"
        :like-handler="handleLike"
        :show-copy="true"
        @show-feed-back="emit('feedback', message.requestId)"
      >
        <!-- 顺序：正文 → 你可能还想了解 → 内容由 AI 生成 → 操作栏 + 时间 -->
        <template #before-actions>
          <!-- 对话内数据结果：表格 / 多类型图表（搜索、筛选、排序、分页、导出） -->
          <data-result-block
            v-if="message.dataResult"
            :data="message.dataResult"
            @quote="emit('quote', $event)"
            @feedback="handleTableFeedback"
          />
          <!-- 你可能还想了解（同步自海外智能投放助手）：回答结束后展示推荐问题卡片 -->
          <gtm-follow-up-card v-if="showGuess" :options="message.guessQuestions || []" @ask="emit('ask', $event)" />
          <p v-if="!replying && !message.loading" :class="$style.aiNote">
            {{ GTM_TIPS.chatAiNote }}
          </p>
        </template>
      </answer-lang-graph>
      <p v-if="stopped" :class="$style.stopped">已停止生成</p>
    </template>
  </article>
</template>

<script setup lang="ts">
/*
 * @Description: 单条消息：用户气泡（Figma）/ AI 回答（ChatBI AnswerLangGraph）/ 错误态（Figma 重试）
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { NTooltip, useMessage } from 'naive-ui';
import { IconCopy, IconFile, IconQuote } from '@arco-design/web-vue/es/icon';
import { GTM_TIPS } from '@chatbi/shared/constants/gtm';
import type { IClarifyCandidate } from '@chatbi/shared/types/gtm-data';
import { splitQuote } from '@chatbi/shared/utils/gtm-data/quote';
import type { ITableFeedback } from '@chatbi/shared/utils/gtm-data/table-quote';
import { copyToClip } from '@chatbi/shared/utils/copy';
import type { IChatErrorInfo } from '@chatbi/shared/composables/gtm/use-gtm-qa-chat';
import { formatTime } from '@chatbi/shared/utils/gtm-format';
import AnswerLangGraph from '@/views/chat/components/Message/AnswerLangGraph.vue';
import GtmQuoteChip from '@/components/gtm/gtm-quote-chip.vue';
import GtmFollowUpCard from '@/components/gtm/gtm-follow-up-card.vue';
import ClarifyCard from './data-result/clarify-card.vue';
import DataResultBlock from './data-result/data-result-block.vue';

interface Props {
  message: Chat.Chat; // 消息
  sessionId: string; // 会话 ID
  replying: boolean; // 本条回答是否正在生成
  error?: IChatErrorInfo; // 异常信息
  stopped: boolean; // 是否被手动停止
  anchorId?: string; // 用户问题的 DOM id（对话目录定位用）
}

const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'ask', question: string): void;
  (e: 'quote', text: string): void;
  (e: 'resolve-clarify', candidate: IClarifyCandidate): void;
  (e: 'like', requestId: string, isLike: string): void;
  (e: 'feedback', requestId: string, target?: string): void;
}>();

const toast = useMessage();
// 用户消息：拆出引用与正文
const userQuote = computed(() => splitQuote(props.message.text));
// 引用胶囊展示文本（换行压成空格）
const quoteInline = computed(() => userQuote.value.quote.replace(/\s+/g, ' ').trim());
// 用户消息文本节点（用于判断是否超过折叠行数）
const userTextRef = ref<HTMLElement | null>(null);
// 用户消息是否超出折叠行数
const userOverflow = ref(false);
// 用户消息是否已展开
const userExpanded = ref(false);

// 用户消息发送时间（Figma：07月29日 14:54）
const userTime = computed(() => {
  const { createDate } = props.message;
  return createDate ? formatTime(Number(createDate), 'MM月DD日 HH:mm') : '';
});
// 猜你想问：回答结束且有推荐问题时展示
const showGuess = computed(
  () => !props.replying && !props.message.loading && !!props.message.guessQuestions?.length,
);

// 文本变化后重新判断是否需要折叠
watch(
  () => userQuote.value.body,
  () => nextTick(checkUserOverflow),
);

onMounted(() => {
  checkUserOverflow();
});

/**
 * 判断用户消息在折叠状态下是否被截断
 */
function checkUserOverflow(): void {
  const el = userTextRef.value;
  if (!el || userExpanded.value) {
    return;
  }
  userOverflow.value = el.scrollHeight > el.clientHeight + 1;
}

/**
 * 复制用户的提问（含引用时复制正文）
 * @returns {Promise<void>} 完成
 */
async function copyQuestion(): Promise<void> {
  try {
    await copyToClip(userQuote.value.body);
    toast.success(GTM_TIPS.copySuccess, { duration: 2000 });
  } catch (error) {
    toast.error(GTM_TIPS.copyFailed);
  }
}
/* ---------- 引用追问：拉选回答文字 → 选区上方浮出胶囊 ---------- */
const answerRef = ref<HTMLElement | null>(null);
const quoteBtn = ref({ visible: false, top: 0, left: 0, text: '' });
/**
 * 拉选结束：选区非空且落在本条回答内时显示胶囊
 */
function handleAnswerMouseUp(): void {
  const sel = window.getSelection();
  const text = sel?.toString().trim() ?? '';
  const root = answerRef.value;
  if (!text || !sel || sel.rangeCount === 0 || !root) {
    quoteBtn.value.visible = false;
    return;
  }
  const range = sel.getRangeAt(0);
  if (!root.contains(range.commonAncestorContainer)) {
    quoteBtn.value.visible = false;
    return;
  }
  const rect = range.getBoundingClientRect();
  const rootRect = root.getBoundingClientRect();
  quoteBtn.value = {
    visible: true,
    top: rect.top - rootRect.top - 40,
    left: rect.left - rootRect.left + rect.width / 2,
    text,
  };
}
/**
 * 点击胶囊：抛出引用文本，收起胶囊并清空选区
 */
function handleQuote(): void {
  emit('quote', quoteBtn.value.text);
  quoteBtn.value.visible = false;
  window.getSelection()?.removeAllRanges();
}
/**
 * 滚动时收起胶囊
 */
function hideQuoteBtn(): void {
  quoteBtn.value.visible = false;
}
onMounted(() => window.addEventListener('scroll', hideQuoteBtn, true));
onBeforeUnmount(() => window.removeEventListener('scroll', hideQuoteBtn, true));
/**
 * 表格局部（整表 / 整行 / 单元格）评价：有用直接提示；没用打开反馈弹窗并带上反馈对象
 * @param {ITableFeedback} payload 评价与反馈对象
 */
function handleTableFeedback(payload: ITableFeedback): void {
  if (payload.rating === 'like') {
    toast.success('已点赞，感谢反馈');
    return;
  }
  emit('feedback', props.message.requestId, payload.target);
}
/**
 * 点赞 / 点踩：只提交评价状态，反馈原因由操作栏的「反馈」按钮单独打开
 * @param {string} isLike '1' 有用 / '0' 无用 / '' 取消
 */
function handleLike(isLike: string): void {
  emit('like', props.message.requestId, isLike);
}
</script>

<style module lang="less">
// 对话内容配色（Figma 67:29901）
@msg-text: @gtm-chat-text;
@msg-accent: @gtm-chat-accent;
@msg-user-bg: @gtm-chat-accent-bg;
@msg-user-time: @gtm-chat-text-weak;
// 用户消息折叠行数
@msg-user-clamp: 8;

// 用户消息：右对齐，气泡下方为发送时间
.userRow {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  margin-bottom: 32px;
}

// 气泡：最宽 540（Figma）/ 内边距 12 16 / 圆角 10 / 浅青底
.userBubble {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  box-sizing: border-box;
  max-width: min(540px, 80%);
  padding: 12px 16px;
  background: @msg-user-bg;
  border-radius: 10px;
}

.userText {
  margin: 0;
  font-size: 15px;
  line-height: 24px;
  white-space: pre-wrap;
  word-break: break-word;
  color: @msg-text;
}

// 折叠：超过 8 行显示省略号
.userTextClamp {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: @msg-user-clamp;
}

.userToggle {
  padding: 0;
  font-size: 15px;
  line-height: 24px;
  color: @msg-accent;
  background: transparent;
  border: none;
  cursor: pointer;
}

// 发送时间行：悬浮整条用户消息时才显示复制按钮与时间；用 opacity 控制，占位高度不变，hover 时与下方回复的间距不跳动
.userMeta {
  display: flex;
  align-items: center;
  gap: 4px;
  opacity: 0;
  transition: opacity 0.15s;
}
.userRow:hover .userMeta,
.userMeta:focus-within {
  opacity: 1;
}
.copyBtn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  color: @gtm-text-3;
  cursor: pointer;
  background: transparent;
  border: none;
  border-radius: 50%;
  transition: background 0.15s;
  &:hover {
    color: @gtm-text-1;
    background: @gtm-fill-2;
  }
}
// 发送时间：14px / 行高 28 / #A1A1A1
.userTime {
  font-size: @gtm-font-14;
  line-height: 28px;
  color: @msg-user-time;
}

// AI 回答：各区块间距 12（Figma Frame 1597881859）
.answer {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 32px;
}

// 引用胶囊：青绿底白字，绝对定位于选区上方
.quoteBtn {
  position: absolute;
  z-index: 20;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 32px;
  padding: 0 14px;
  font-size: 13px;
  font-weight: 500;
  color: @gtm-white;
  white-space: nowrap;
  cursor: pointer;
  background: @gtm-primary;
  border: none;
  border-radius: 16px;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.08);
  transform: translateX(-50%);
  &:hover {
    opacity: 0.88;
  }
}
// 失败标题（Figma ChainOfThoughtHeader 失败态）：15px / 行高 24 / #FB2C36
.failTitle {
  font-size: 15px;
  line-height: 24px;
  color: @gtm-chat-danger;
}

// 兜底文案：15px / 行高 24 / #262626
.userFiles {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: flex-end;
  max-width: 100%;
  margin-bottom: 8px;
}
.userFile {
  display: flex;
  gap: 10px;
  align-items: center;
  width: 240px;
  max-width: 100%;
  padding: 10px 12px;
  background: @gtm-white;
  border: 1px solid @gtm-border-2;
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
  font-size: @gtm-font-14;
  font-weight: 500;
  color: @gtm-text-1;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.userFileMeta {
  font-size: @gtm-font-12;
  color: @gtm-text-3;
}
.errorText {
  margin: 0;
  font-size: 15px;
  line-height: 24px;
  color: @msg-text;
}

// 已停止 / 内容由 AI 生成：14px / 行高 20 / text-3
.stopped,
.aiNote {
  margin: 0;
  font-size: @gtm-font-14;
  line-height: 20px;
  color: @gtm-text-3;
}
</style>
