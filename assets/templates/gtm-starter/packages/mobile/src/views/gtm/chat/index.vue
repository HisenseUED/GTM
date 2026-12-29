<template>
  <div :class="$style.page">
    <div ref="scrollRef" :class="$style.scroll" @scroll="handleScroll">
      <div :class="$style.inner">
        <!-- 加载中 / 加载失败 -->
        <gtm-state
          v-if="chat.loading.value || chat.loadError.value"
          :loading="chat.loading.value"
          :error="chat.loadError.value"
          error-text="加载失败，请重试"
          @retry="loadFromRoute"
        />

        <!-- 欢迎态 -->
        <chat-welcome
          v-else-if="!chat.messages.value.length"
          :key="welcomeKey"
          :questions="questions"
          :can-refresh="canRefresh"
          @refresh="refreshQuestions"
          @ask="handleSend"
        />

        <!-- 会话视图 -->
        <template v-else>
          <gtm-alert
            v-if="chat.dataDeadline.value && restoreAlertVisible"
            type="info"
            closable
            :class="$style.restore"
            @close="restoreAlertVisible = false"
          >
            原数据截止 {{ formatTime(chat.dataDeadline.value) }}，再次追问将重新取数，结果可能变化
          </gtm-alert>
          <div aria-live="polite">
            <template v-for="item in chat.messages.value" :key="`${item.requestId}-${item.inversion ? 'q' : 'a'}`">
              <chat-user-message
                v-if="item.inversion"
                :text="item.text"
                :attachments="item.attachments"
                :time-text="item.createDate ? formatTime(Number(item.createDate), 'MM月DD日 HH:mm') : ''"
              />
              <chat-answer
                v-else
                :message="item"
                :replying="chat.replying.value === item.requestId"
                :error="chat.errors.value[item.requestId]"
                :stopped="!!chat.stopped.value[item.requestId]"
                :retrying="retryingId === item.requestId"
                @retry="handleRetry"
                @ask="handleSend"
                @quote="quotedText = $event"
                @resolve-clarify="chat.resolveClarify"
                @like="handleLike"
                @feedback="openFeedback"
              />
            </template>
          </div>
        </template>
      </div>
    </div>

    <!-- 输入区（置底按钮浮于其上方） -->
    <div :class="$style.sender">
      <mobile-back-to-bottom
        v-show="!stickBottom && chat.messages.value.length"
        :is-replying="chat.isGenerating.value"
        @scroll-to-bottom="scrollToBottom(true)"
      />
      <chat-input
        :generating="chat.isGenerating.value"
        :quote="quotedText"
        @send="handleSend"
        @stop="chat.stop"
        @clear-quote="quotedText = ''"
      />
    </div>

    <chat-feedback-sheet v-model:show="feedbackVisible" :submit="submitFeedback" />
  </div>
</template>

<script setup lang="ts">
/*
 * @Description: 移动端新建对话 / 会话详情：数据流与 Web 端一致（useGtmQaChat：LangGraph 流式、停止、重试、
 *   点赞点踩、反馈），视觉按 Figma 移动端（欢迎态、输入框、错误态）
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { showToast } from 'vant';
import { useGtmQaChat } from '@chatbi/shared/composables/gtm/use-gtm-qa-chat';
import { GTM_ROUTES, GTM_TIPS, RECOMMEND_QUESTIONS } from '@chatbi/shared/constants/gtm';
import { useRecommendQuestions } from '@chatbi/shared/composables/gtm/use-recommend-questions';
import { useGtmStore } from '@chatbi/shared/store/modules/gtm';
import { joinQuote } from '@chatbi/shared/utils/gtm-data/quote';
import { formatTime } from '@chatbi/shared/utils/gtm-format';
import MobileBackToBottom from '@/components/MobileBackToBottom.vue';
import GtmState from '@/components/gtm/gtm-state.vue';
import ChatAnswer from './chat-answer.vue';
import ChatFeedbackSheet from './chat-feedback-sheet.vue';
import ChatInput from './chat-input.vue';
import ChatUserMessage from './chat-user-message.vue';
import GtmAlert from '@/components/gtm/gtm-alert.vue';
import ChatWelcome from './chat-welcome.vue';
import type { IGtmFileBrief } from '@chatbi/shared/types/gtm-files';
import { useGtmNavTitle } from '@/composables/use-gtm-nav-title';
import { showLikeToast } from '@/utils/gtm-toast';

defineOptions({ name: 'GtmChat' });

// 距底部多少像素内视为"在底部"，自动跟随滚动
const STICK_THRESHOLD = 60;

const route = useRoute();
const router = useRouter();
const gtmStore = useGtmStore();

// 滚动容器
const scrollRef = ref<HTMLElement | null>(null);
// 是否跟随到底部
const stickBottom = ref(true);
// 欢迎态 key（重置推荐问题防连点状态）
const welcomeKey = ref(0);
// 引用追问：当前被引用的回答文本
const quotedText = ref('');
// 重试中的回答
const retryingId = ref('');
// 反馈弹窗
const feedbackVisible = ref(false);
// 待反馈回答
const feedbackRequestId = ref('');
// 跳过下一次路由触发的加载（新会话写入地址时使用）
let skipRouteLoad = false;

const chat = useGtmQaChat({
  // 每帧数据到达：停留在底部时跟随滚动
  onMessage: () => {
    if (stickBottom.value) {
      scrollToBottom();
    }
  },
});

// 会话标题同步到布局顶栏（新建对话为空，顶栏显示“新对话”）
const { chatTitle } = useGtmNavTitle();
watch(
  () => chat.sessionTitle.value,
  (title) => {
    chatTitle.value = title;
  },
  { immediate: true },
);
onBeforeUnmount(() => {
  chatTitle.value = '';
});

// 推荐问题（按账号默认品类，无权限区分细分品类时统一回退到默认文案）
const recommendPool = computed(
  () => RECOMMEND_QUESTIONS[gtmStore.defaultCategory] || RECOMMEND_QUESTIONS['平板电视'],
);
// 欢迎态每次展示 3 个，支持换一换
const { questions, canRefresh, refresh: refreshQuestions } = useRecommendQuestions(recommendPool);

// 路由变化：切换会话或新建对话
watch(
  () => [route.params.id, route.query.t],
  () => loadFromRoute(),
);

// 新会话创建后刷新最近对话，并把会话 ID 写入地址
watch(
  () => chat.sessionCreated.value,
  () => {
    gtmStore.loadRecentSessions();
    skipRouteLoad = true;
    router.replace({ name: GTM_ROUTES.chat, params: { id: chat.sessionId.value } });
  },
);

// 其他页面发起的追问
watch(
  () => gtmStore.pendingQuestion,
  (question) => {
    if (question) {
      consumePending();
    }
  },
);

onMounted(() => {
  if (gtmStore.pendingQuestion) {
    consumePending();
    return;
  }
  loadFromRoute();
});

/**
 * 根据路由加载会话或重置为欢迎态
 * @returns {Promise<void>} 完成
 */
// 「原数据截止」提示：可关闭，再次进入会话时重新提示
const restoreAlertVisible = ref(true);
async function loadFromRoute(): Promise<void> {
  restoreAlertVisible.value = true;
  if (skipRouteLoad) {
    skipRouteLoad = false;
    return;
  }
  const id = String(route.params.id || '');
  if (id) {
    await chat.loadSession(id);
    scrollToBottom(true);
    return;
  }
  chat.reset();
  welcomeKey.value += 1;
}

/**
 * 消费跨页面追问：新建对话并发送
 * @returns {Promise<void>} 完成
 */
async function consumePending(): Promise<void> {
  const question = gtmStore.consumePendingQuestion();
  if (route.params.id) {
    // 先回到新建对话地址，跳过本次路由变化触发的重置
    skipRouteLoad = true;
    await router.replace({ name: GTM_ROUTES.chat });
  }
  chat.reset();
  handleSend(question);
}

/**
 * 发送问题（生成中不允许发送新消息）
 * @param {string} question 问题
 * @returns {Promise<void>} 完成
 */
async function handleSend(question: string, files?: IGtmFileBrief[]): Promise<void> {
  if (chat.isGenerating.value) {
    showToast('正在生成中，请先停止后再发送');
    return;
  }
  // 引用追问：把被引用的回答拼到问题前，发送后清空引用
  const text = quotedText.value ? joinQuote(quotedText.value, question) : question;
  quotedText.value = '';
  const briefs = Array.isArray(files) ? files : [];
  const task = chat.send(text, briefs.length ? briefs : undefined);
  scrollToBottom(true);
  await task;
}

/**
 * 重试失败回答
 * @param {string} requestId 请求 ID
 * @returns {Promise<void>} 完成
 */
async function handleRetry(requestId: string): Promise<void> {
  retryingId.value = requestId;
  const started = await chat.retry(requestId);
  retryingId.value = '';
  if (!started) {
    showToast(GTM_TIPS.retryLimit);
  }
}

/**
 * 点赞 / 点踩 / 取消
 * @param {string} requestId 请求 ID
 * @param {string} isLike 状态
 * @returns {Promise<void>} 完成
 */
async function handleLike(requestId: string, isLike: string): Promise<void> {
  try {
    await chat.setLike(requestId, isLike);
    // 仅点赞（有用）成功给出带图标的提示；点踩会继续弹出反馈，取消不提示
    if (isLike === '1') {
      showLikeToast();
    }
  } catch (error) {
    showToast('反馈提交失败，请稍后重试');
  }
}

/**
 * 打开反馈原因弹窗
 * @param {string} requestId 请求 ID
 */
function openFeedback(requestId: string): void {
  feedbackRequestId.value = requestId;
  feedbackVisible.value = true;
}

/**
 * 提交反馈原因
 * @param {string[]} reasons 原因
 * @param {string} remark 补充
 * @returns {Promise<void>} 完成
 */
async function submitFeedback(reasons: string[], remark: string): Promise<void> {
  try {
    // 提交反馈即视为点踩：先记录点踩状态，再提交原因，取消弹窗则不产生任何状态变化
    await chat.setLike(feedbackRequestId.value, '0');
    await chat.sendFeedback(feedbackRequestId.value, reasons, remark);
    showToast('反馈提交成功');
  } catch (error) {
    showToast('反馈提交失败，请稍后重试');
    throw error;
  }
}

/**
 * 记录用户是否停留在底部
 */
function handleScroll(): void {
  const el = scrollRef.value;
  if (el) {
    stickBottom.value = el.scrollHeight - el.scrollTop - el.clientHeight < STICK_THRESHOLD;
  }
}

/**
 * 滚动到底部
 * @param {boolean} force 是否强制（恢复跟随）
 */
function scrollToBottom(force = false): void {
  if (force) {
    stickBottom.value = true;
  }
  nextTick(() => {
    const el = scrollRef.value;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  });
}
</script>

<style module lang="less">
.page {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}

.inner {
  padding: 12px 16px 8px;
}

// 提示条与下方内容的间距
.restore {
  margin: 0 0 12px;
}

.sender {
  position: relative;
  flex-shrink: 0;
  padding: 4px 16px calc(12px + env(safe-area-inset-bottom));
}
</style>
