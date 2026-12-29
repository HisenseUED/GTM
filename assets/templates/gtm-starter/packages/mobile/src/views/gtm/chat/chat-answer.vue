<template>
  <article ref="answerRef" :class="$style.answer" :aria-busy="replying">
    <!-- 引用：长按选中回答文字后，在选区上方浮出「引用」胶囊 -->
    <button
      v-if="quoteBtn.visible"
      type="button"
      :class="$style.quoteBtn"
      :style="{ top: `${quoteBtn.top}px`, left: `${quoteBtn.left}px` }"
      @mousedown.prevent
      @touchend.prevent="handleQuote"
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
    <!-- 错误态（Figma 移动端-错误：提示 + 取消 / 重试） -->
    <template v-else-if="message.error && error">
      <div v-if="!dismissed" :class="$style.errorBox" role="alert">
        <div :class="$style.errorHead">
          <van-icon name="warning" size="16" :class="$style.errorIcon" />
          <span>{{ error.message }}</span>
        </div>
        <span v-if="error.detail" :class="$style.trace">{{ error.detail }}</span>
        <div :class="$style.errorActions">
          <van-button size="small" @click="dismissed = true"> 取消 </van-button>
          <van-button
            size="small"
            type="primary"
            :loading="retrying"
            @click="handlePrimary"
          >
            {{ GTM_ERROR_ACTION_TEXT[error.action || 'retry'] }}
          </van-button>
        </div>
      </div>
    </template>

    <template v-else>
      <!-- 思考过程：子智能体 + 工具调用 -->
      <mobile-collapsible-process
        v-if="hasProcess"
        :title="replying ? '任务思考中' : '已完成思考'"
        :thinking="replying"
        :finished="!replying"
      >
        <div :class="$style.process">
          <lang-graph-tool-call-box
            v-for="call in view.toolCalls"
            :key="call.id"
            :tool-call="call"
            :is-loading="replying"
          />
        </div>
      </mobile-collapsible-process>

      <!-- 正文 -->
      <markdown-content v-if="view.content" :class="$style.markdown" :content="view.content" :backcolor="false" />
      <van-loading v-else-if="replying || message.loading" size="16" :class="$style.waiting"> 正在分析... </van-loading>

      <p v-if="stopped" :class="$style.tip">已停止生成</p>

      <!-- 对话内数据结果：表格 / 多类型图表（搜索、筛选、排序、分页、导出） -->
      <data-result-block v-if="message.dataResult" :data="message.dataResult" />
      <!-- 结束后：你可能还想了解 → 内容由 AI 生成 → 操作栏 + 时间 -->
      <template v-if="isDone">
        <gtm-follow-up-card v-if="message.guessQuestions?.length" :options="message.guessQuestions" @ask="emit('ask', $event)" />
        <p :class="$style.tip">{{ GTM_TIPS.aiNote }}</p>
        <chat-actions
          v-if="view.content"
          :is-like="message.isLike || ''"
          :create-date="message.createDate"
          :show-copy="true"
          @change="handleLike"
          @copy="handleCopy"
          @feedback="emit('feedback', message.requestId)"
          @report="handleReport"
        />
      </template>
    </template>
  </article>
</template>

<script setup lang="ts">
/*
 * @Description: 移动端 AI 回答：LangGraph 消息合并（buildAnswerView）→ 思考过程 / 正文 / 操作栏 / 猜你想问 / 错误重试
 *   复用 ChatBI 移动端 MobileCollapsibleProcess、MobileOperations 与共享 MarkdownContent、LangGraphToolCallBox
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { showToast } from 'vant';
import { IconQuote } from '@arco-design/web-vue/es/icon';
import { GTM_REPORT_FILE_PREFIX, GTM_TIPS } from '@chatbi/shared/constants/gtm';
import { exportMarkdownToDocx } from '@chatbi/shared/utils/gtm-docx';
import LangGraphToolCallBox from '@chatbi/shared/components/LangGraphToolCallBox/index.vue';
import MarkdownContent from '@chatbi/shared/components/MarkdownContent/index.vue';
import type { IChatErrorInfo } from '@chatbi/shared/composables/gtm/use-gtm-qa-chat';
import type { IClarifyCandidate } from '@chatbi/shared/types/gtm-data';
import type { ProcessedMessage } from '@chatbi/shared/types/langgraph';
import { copyToClip } from '@chatbi/shared/utils/copy';
import { buildAnswerView } from '@chatbi/shared/utils/gtm-langgraph';
import GtmFollowUpCard from '@/components/gtm/gtm-follow-up-card.vue';
import MobileCollapsibleProcess from '@/views/chat/components/MobileCollapsibleProcess.vue';
import { GTM_ERROR_ACTION_TEXT } from '@chatbi/shared/constants/gtm-errors';
import ChatActions from './chat-actions.vue';
import ClarifyCard from './data-result/clarify-card.vue';
import DataResultBlock from './data-result/data-result-block.vue';

interface Props {
  message: Chat.Chat; // 消息
  replying: boolean; // 本条回答是否正在生成
  error?: IChatErrorInfo; // 异常信息
  stopped: boolean; // 是否被手动停止
  retrying: boolean; // 重试中
}

const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'retry', requestId: string): void;
  (e: 'ask', question: string): void;
  (e: 'quote', text: string): void;
  (e: 'resolve-clarify', candidate: IClarifyCandidate): void;
  (e: 'like', requestId: string, isLike: string): void;
  (e: 'feedback', requestId: string): void;
}>();

// 错误操作框是否已取消
const dismissed = ref(false);
/**
 * 报错条主按钮：重试走重新提交；联系管理员 / 重新登录为演示提示并关闭
 */
function handlePrimary(): void {
  const action = props.error?.action;
  if (action === 'contact-admin' || action === 'relogin') {
    dismissed.value = true;
    showToast(action === 'relogin' ? '正在跳转登录页（演示）' : '已通知管理员（演示）');
    return;
  }
  emit('retry', props.message.requestId);
}

// 合并后的回答视图
const view = computed(() => buildAnswerView(props.message.processedMessages as ProcessedMessage[] | undefined));
// 当前帧是否有思考过程
const hasProcessNow = computed(() => view.value.toolCalls.length > 0);
// 思考过程是否出现过：流式中 values 快照可能让工具调用短暂为空，锁存后不再卸载面板，避免展开状态被重置
const hasProcess = ref(hasProcessNow.value);
watch(hasProcessNow, (val) => {
  if (val) {
    hasProcess.value = true;
  }
});
// 是否已结束
const isDone = computed(() => !props.replying && !props.message.loading);

/* ---------- 引用：长按选中回答文字 → 选区上方浮出胶囊 ---------- */
const answerRef = ref<HTMLElement | null>(null);
const quoteBtn = ref({ visible: false, top: 0, left: 0, text: '' });
let selectionTimer: ReturnType<typeof setTimeout> | undefined;
/**
 * 选区变化：选区非空且落在本条回答的正文内（不含数据结果块）时显示胶囊
 */
function syncSelection(): void {
  const sel = window.getSelection();
  const text = sel?.toString().trim() ?? '';
  const root = answerRef.value;
  if (!text || !sel || sel.rangeCount === 0 || !root) {
    quoteBtn.value.visible = false;
    return;
  }
  const range = sel.getRangeAt(0);
  const container = range.commonAncestorContainer;
  const el = container instanceof Element ? container : container.parentElement;
  if (!root.contains(container) || el?.closest('section[aria-label]')) {
    quoteBtn.value.visible = false;
    return;
  }
  const rect = range.getBoundingClientRect();
  const rootRect = root.getBoundingClientRect();
  quoteBtn.value = {
    visible: true,
    top: Math.max(0, rect.top - rootRect.top - 44),
    left: Math.min(Math.max(rect.left - rootRect.left + rect.width / 2, 48), rootRect.width - 48),
    text,
  };
}
/**
 * 选区变化（防抖，长按选词时系统会连续触发）
 */
function handleSelectionChange(): void {
  clearTimeout(selectionTimer);
  selectionTimer = setTimeout(syncSelection, 150);
}
/**
 * 点击胶囊：抛出引用文本，收起胶囊并清空选区
 */
function handleQuote(): void {
  if (!quoteBtn.value.visible) {
    return;
  }
  emit('quote', quoteBtn.value.text);
  quoteBtn.value.visible = false;
  window.getSelection()?.removeAllRanges();
}
onMounted(() => document.addEventListener('selectionchange', handleSelectionChange));
onBeforeUnmount(() => {
  document.removeEventListener('selectionchange', handleSelectionChange);
  clearTimeout(selectionTimer);
});
/**
 * 点赞 / 点踩：提交评价状态（点踩时操作栏另行触发反馈弹窗）
 * @param {string} isLike '1' 有用 / '0' 无用 / '' 取消
 */
function handleLike(isLike: string): void {
  emit('like', props.message.requestId, isLike);
}

/**
 * 生成报告：与 PC 端一致，前端将 AI 回答导出为 Word（.docx）并下载
 */
function handleReport(): void {
  const content = view.value.content.trim();
  if (!content) {
    showToast(GTM_TIPS.reportEmpty);
    return;
  }
  try {
    exportMarkdownToDocx(content, GTM_REPORT_FILE_PREFIX);
    showToast(GTM_TIPS.reportDone);
  } catch (error) {
    showToast(GTM_TIPS.reportFailed);
  }
}

/**
 * 复制正文
 * @returns {Promise<void>} 完成
 */
async function handleCopy(): Promise<void> {
  try {
    await copyToClip(view.value.content);
    showToast('已复制');
  } catch (error) {
    showToast('复制失败');
  }
}
</script>

<style module lang="less">
// 回答正文里的表格：描边 / 分割线统一为较深灰，表头为灰底 fill-2（覆盖 Markdown 表格的色板变量）
.markdown {
  --ads-border-1: @gtm-border-2;
  --ads-border-2: @gtm-border-2;
  --ads-fill-1: @gtm-fill-2;
}
// 回答：各区块间距 12，与下一条消息间距 32（Figma Frame 1597881859）
.answer {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 32px;
  font-size: @gtm-font-14;
  line-height: 24px;
  color: @gtm-text-1;
}

.process {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-left: 8px;
  border-left: 2px solid @gtm-border-2;
}


.waiting {
  align-self: flex-start;
}

// 已停止 / 内容由 AI 生成：14px / 灰色
.tip {
  margin: 0;
  font-size: @gtm-font-14;
  line-height: 20px;
  color: @gtm-text-3;
}

// 猜你想问（Figma Preview Card）：无底色，左文右发送图标，按下灰底圆角 10
.errorText {
  margin: 0;
}

.errorBox {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px;
  background: @gtm-danger-bg-5;
  border: 1px solid @gtm-danger-bg;
  border-radius: @gtm-radius-8;
}

.errorHead {
  display: flex;
  align-items: center;
  gap: 8px;
}

.errorIcon {
  color: @gtm-danger;
}

.trace {
  font-size: @gtm-font-12;
  word-break: break-all;
  color: @gtm-text-3;
}

.errorActions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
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
  font-size: @gtm-font-14;
  font-weight: 500;
  color: @gtm-white;
  white-space: nowrap;
  background: @gtm-primary;
  border: none;
  border-radius: 16px;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.12);
  transform: translateX(-50%);
}
</style>
