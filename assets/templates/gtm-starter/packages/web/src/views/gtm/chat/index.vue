<template>
  <div :class="[$style.page, isWelcome && $style.pageWelcome]">
    <div ref="scrollRef" :class="$style.scroll" @scroll="handleScroll">
      <div :class="[$style.inner, isWelcome && $style.innerWelcome]">
        <!-- 加载历史对话：骨架屏占位 -->
        <chat-skeleton v-if="chat.loading.value" />
        <!-- 加载失败 -->
        <gtm-state
          v-else-if="chat.loadError.value"
          :error="chat.loadError.value"
          error-text="加载失败，请重试"
          @retry="loadFromRoute"
        />

        <!-- 欢迎态（Figma） -->
        <chat-welcome
          v-else-if="isWelcome"
          :key="welcomeKey"
          :questions="questions"
          :can-refresh="canRefresh"
          @refresh="refreshQuestions"
          @ask="handleSend"
        >
          <!-- 欢迎态：输入框居中，位于欢迎语与推荐问题之间 -->
          <template #sender>
            <chat-input
              :generating="chat.isGenerating.value"
              :quote="quotedText"
              @send="handleSend"
              @stop="chat.stop"
              @clear-quote="quotedText = ''"
            />
          </template>
        </chat-welcome>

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
            <chat-message-item
              v-for="(item, index) in chat.messages.value"
              :key="`${item.requestId}-${item.inversion ? 'q' : 'a'}`"
              :anchor-id="item.inversion ? getAnchorId(index) : undefined"
              :message="item"
              :session-id="chat.sessionId.value"
              :replying="chat.replying.value === item.requestId"
              :error="chat.errors.value[item.requestId]"
              :stopped="!!chat.stopped.value[item.requestId]"
              @ask="handleSend"
              @quote="quotedText = $event"
              @resolve-clarify="chat.resolveClarify"
              @like="handleLike"
              @feedback="openFeedback"
            />
          </div>
        </template>
      </div>
    </div>

    <!-- 输入区（欢迎态时输入框在页面中央，此处不显示） -->
    <div v-if="!isWelcome" :class="$style.sender">
      <!-- 置底按钮（复用 ChatBI BackToBottom，浮于输入区上方） -->
      <transition name="fade">
        <div v-show="!stickBottom && chat.messages.value.length">
          <back-to-bottom :is-replying="chat.isGenerating.value" @scroll-to-bottom="scrollToBottom(true)" />
        </div>
      </transition>
      <!-- 最新一条回答失败：输入框上方提示条（取消关闭，重试重新提交原问题） -->
      <chat-error-alert
        v-if="activeError"
        :error="activeError.info"
        :retrying="retryingId === activeError.requestId"
        @cancel="dismissedErrorId = activeError.requestId"
        @primary="handleErrorPrimary(activeError.requestId, activeError.info.action)"
      />
      <chat-input
        :generating="chat.isGenerating.value"
        :quote="quotedText"
        :placeholder="CHAT_FOLLOWUP_PLACEHOLDER"
        @send="handleSend"
        @stop="chat.stop"
        @clear-quote="quotedText = ''"
      />
    </div>

    <!-- 对话目录：问题 ≥ 2 时浮于右侧，点击定位到对应问题 -->
    <chat-directory :items="directoryItems" :scroll-el="scrollRef" @jump="stickBottom = false" />

    <chat-feedback-modal v-model:show="feedbackVisible" :target="feedbackTarget" :submit="submitFeedback" />
  </div>
</template>

<script setup lang="ts">
/*
 * @Description: 新建对话 / 会话详情：交互对齐 ChatBI QaChatPanel（LangGraph 流式、思考过程、子智能体、猜你想问、
 *   点赞点踩、反馈、置底），视觉按 Figma（欢迎态、输入框、反馈弹窗、错误重试）
 */
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useMessage } from 'naive-ui';
import { useGtmQaChat } from '@chatbi/shared/composables/gtm/use-gtm-qa-chat';
import { CHAT_FOLLOWUP_PLACEHOLDER, GTM_ROUTES, GTM_TIPS, RECOMMEND_QUESTIONS } from '@chatbi/shared/constants/gtm';
import { useRecommendQuestions } from '@chatbi/shared/composables/gtm/use-recommend-questions';
import { useGtmStore } from '@chatbi/shared/store/modules/gtm';
import { joinQuote, splitQuote } from '@chatbi/shared/utils/gtm-data/quote';
import { formatTime } from '@chatbi/shared/utils/gtm-format';
import BackToBottom from '@/components/backbottom/BackToBottom.vue';
import GtmState from '@/components/gtm/gtm-state.vue';
import ChatDirectory from './chat-directory.vue';
import ChatErrorAlert from './chat-error-alert.vue';
import ChatSkeleton from './chat-skeleton.vue';
import type { IDirectoryItem } from './chat-directory.vue';
import ChatFeedbackModal from './chat-feedback-modal.vue';
import type { GtmErrorAction } from '@chatbi/shared/constants/gtm-errors';
import type { IGtmFileBrief } from '@chatbi/shared/types/gtm-files';
import GtmAlert from '@/components/gtm/gtm-alert.vue';
import ChatInput from './chat-input.vue';
import ChatMessageItem from './chat-message-item.vue';
import ChatWelcome from './chat-welcome.vue';

defineOptions({ name: 'GtmChat' });

// 距底部多少像素内视为"在底部"，自动跟随滚动
const STICK_THRESHOLD = 80;

const route = useRoute();
const router = useRouter();
const message = useMessage();
const gtmStore = useGtmStore();

// 滚动容器
const scrollRef = ref<HTMLElement | null>(null);
// 是否跟随到底部
const stickBottom = ref(true);
// 欢迎态 key（重置推荐问题防连点状态）
const welcomeKey = ref(0);
// 重试中的回答
const retryingId = ref('');
// 已点击「取消」关闭提示条的失败回答
const dismissedErrorId = ref('');
// 引用追问：当前被引用的回答文本
const quotedText = ref('');
// 目录 / 历史对话标题最多展示 30 字，超出截断
const TITLE_MAX = 30;
/**
 * 截断目录标题
 * @param {string} text 原文
 * @returns {string} 截断后的文本
 */
function truncateTitle(text: string): string {
  const t = text.trim();
  return t.length > TITLE_MAX ? `${t.slice(0, TITLE_MAX)}…` : t;
}
// 反馈弹窗
const feedbackVisible = ref(false);
// 表格局部反馈的对象描述（整答反馈为空）
const feedbackTarget = ref('');
// 待反馈回答
const feedbackRequestId = ref('');
// 跳过下一次路由触发的加载（追问跳转时使用）
let skipRouteLoad = false;

const chat = useGtmQaChat({
  // 每帧数据到达：停留在底部时跟随滚动
  onMessage: () => {
    if (stickBottom.value) {
      scrollToBottom();
    }
  },
});

// 是否为欢迎态（新建对话：无消息且未处于加载 / 加载失败）
const isWelcome = computed(() => !chat.loading.value && !chat.loadError.value && !chat.messages.value.length);

// 最新一条回答的失败信息（未被取消、且不在重新生成中时显示提示条）
const activeError = computed(() => {
  const last = chat.messages.value[chat.messages.value.length - 1];
  const info = last && !last.inversion && last.error ? chat.errors.value[last.requestId] : undefined;
  if (!info || dismissedErrorId.value === last.requestId) {
    return null;
  }
  return { requestId: last.requestId, info };
});

// 对话目录：按消息下标生成唯一 key（同一问题重复提问时 requestId 可能相同）
const directoryItems = computed<IDirectoryItem[]>(() =>
  chat.messages.value.flatMap((item, index) =>
    item.inversion ? [{ key: getAnchorId(index), title: truncateTitle(splitQuote(item.text).body) }] : [],
  ),
);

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

// 新会话创建后刷新侧边栏最近对话，并把会话 ID 写入地址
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
    message.warning('正在生成中，请先停止后再发送');
    return;
  }
  // 引用追问：把被引用的回答拼到问题前，发送后清空引用
  const text = quotedText.value ? joinQuote(quotedText.value, question) : question;
  quotedText.value = '';
  const task = chat.send(text, Array.isArray(files) ? files : undefined);
  scrollToBottom(true);
  await task;
}

/**
 * 重试失败回答
 * @param {string} requestId 请求 ID
 * @returns {Promise<void>} 完成
 */
async function handleErrorPrimary(requestId: string, action?: GtmErrorAction): Promise<void> {
  if (action === 'contact-admin') {
    dismissedErrorId.value = requestId;
    message.success('已通知管理员（演示）');
    return;
  }
  if (action === 'relogin') {
    dismissedErrorId.value = requestId;
    message.success('正在跳转登录页（演示）');
    return;
  }
  await handleRetry(requestId);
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
    message.warning(GTM_TIPS.retryLimit);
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
  } catch (error) {
    message.error('反馈提交失败，请稍后重试');
  }
}

/**
 * 打开反馈原因弹窗
 * @param {string} requestId 请求 ID
 */
function openFeedback(requestId: string, target = ''): void {
  feedbackRequestId.value = requestId;
  feedbackTarget.value = target;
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
    // 表格局部反馈不改变整条回答的点赞状态，反馈对象附在补充说明里
    if (!feedbackTarget.value) {
      await chat.setLike(feedbackRequestId.value, '0');
    }
    await chat.sendFeedback(
      feedbackRequestId.value,
      reasons,
      feedbackTarget.value ? `【反馈对象】${feedbackTarget.value}\n${remark}`.trim() : remark,
    );
    message.success('反馈提交成功');
  } catch (error) {
    message.error('反馈提交失败，请稍后重试');
    throw error;
  }
}

/**
 * 用户问题的 DOM id（对话目录定位用）
 * @param {number} index 消息下标
 * @returns {string} DOM id
 */
function getAnchorId(index: number): string {
  return `gtm-chat-q-${index}`;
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
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;

}

// 背景方格线（Figma 182:82903）：仅新建对话（欢迎态）显示；1px #F2F3F5、间距 84.29，叠径向渐变遮罩，中心清晰向四周渐隐
.pageWelcome {
  &::before {
    position: absolute;
    inset: 0;
    z-index: 0;
    content: "";
    pointer-events: none;
    background-image:
      linear-gradient(to right, @gtm-fill-2 1px, transparent 1px),
      linear-gradient(to bottom, @gtm-fill-2 1px, transparent 1px);
    background-position: 0 -1px;
    background-size: 84.2857px 84.2857px;
    mask-image: radial-gradient(ellipse 50% 50% at 50% 50%, #000 0%, transparent 100%);
  }
}

.scroll {
  position: relative;
  z-index: 1;
  flex: 1;
  min-height: 0;
  // 欢迎态背景光晕会超出左右边界，禁止其撑出内层横向滚动条（横向滚动统一由布局 main 承担）
  overflow-x: hidden;
  overflow-y: auto;
  .custom-scrollbar();
}

// 对话框宽度：随右侧内容区缩放，最小 768、最大 900（含左右内边距）
.inner {
  box-sizing: border-box;
  width: 100%;
  min-width: @gtm-chat-min-width;
  max-width: @gtm-chat-width;
  margin: 0 auto;
  // 对话区顶部留白 40（Figma 67:29904）
  padding: 40px 24px 24px;
}

// 欢迎态：内容整体垂直居中（上下内边距对称，避免视觉偏移）
.innerWelcome {
  display: flex;
  padding-block: 24px;
  align-items: center;
  justify-content: center;
  min-height: 100%;
}

.restore {
  margin-bottom: 16px;
}

.sender {
  position: relative;
  box-sizing: border-box;
  width: 100%;
  min-width: @gtm-chat-min-width;
  max-width: @gtm-chat-width;
  margin: 0 auto;
  // BackToBottom 自身相对本容器定位在输入区上方居中
  z-index: 5;
  padding: 0 24px 24px;

  // 输入框上方 40px 白色渐变（从上到下透明度 0% → 100%），滚动时内容在此渐隐
  &::before {
    position: absolute;
    right: 0;
    bottom: 100%;
    left: 0;
    height: 40px;
    content: '';
    pointer-events: none;
    background: linear-gradient(180deg, rgba(255, 255, 255, 0) 0%, @gtm-white 100%);
  }
}
</style>
