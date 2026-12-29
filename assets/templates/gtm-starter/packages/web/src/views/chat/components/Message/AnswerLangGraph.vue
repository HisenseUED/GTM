<!--
 * @Author: GTM
 * @Date: 2026-09-18 14:28:56
 * @LastEditors: GTM
 * @LastEditTime: 2026-09-18 21:51:19
 * @FilePath: \overseas-ecommerce-ad-platform-front\packages\web\src\views\chat\components\Message\AnswerLangGraph.vue
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
-->
<script lang="ts" setup>
/**
 * AnswerLangGraph 组件
 *
 * LangGraph 模式下的消息渲染入口
 */
import { computed } from 'vue';
import type { ProcessedMessage, InterruptData, ActionRequest, ReviewConfig } from '@chatbi/shared/types/langgraph';
import { useChat } from '@/views/chat/hooks/useChat';
import LangGraphChatMessage from './components/langGraph/LangGraphChatMessage.vue';
import GuessQuestions from './components/GuessQuestions.vue';
import CollapsibleProcess from '@chatbi/shared/components/CollapsibleProcess/index.vue';
import { useQiankunStore } from '@chatbi/shared/store/modules/qiankun/index';
import {
  MESSAGE_SOURCE,
  SYSTEM_ERROR_MESSAGE_ID_PREFIX,
  type MessageSource,
} from '@chatbi/shared/constants/enum';
import type { SystemAlert as SystemAlertData } from '@chatbi/shared/types/systemAlert';
import SystemAlert from '@/components/common/SystemAlert/index.vue';
import { t } from '@chatbi/shared/locales';

const { getReplying } = useChat();
const qiankunStore = useQiankunStore();
// 最小高度：视口高度减去固定偏移和主应用头部
const minHeightStyle = computed(
  () => `calc(100vh - 560px - ${qiankunStore?.state?.headerHeight || '0px'})`,
);
// Props
const props = defineProps<{
  processedMessages: ProcessedMessage[];
  interrupt?: InterruptData;
  actionRequestsMap?: Record<string, ActionRequest>;
  reviewConfigsMap?: Record<string, ReviewConfig>;
  loading?: boolean;
  uuid: string;
  contentType: string;
  requestId: string;
  extend?: Chat.Extend;
  isLike?: string | null;
  guessQuestions?: string[];
  /** 本次问答总耗时（秒），来自 SSE end 事件 */
  elapsedSeconds?: number;
  /** 回答生成时间：历史记录取接口 createDate，新对话取发起时刻 */
  createDate?: string | number;
  /** 消息渲染来源场景（chat/report/dashboard），默认 chat */
  source?: MessageSource;
  /**
   * 是否禁用回复中的滚动锚定占位高度（min-height）。
   * chat 页依赖该占位把回复中的新消息顶到视口顶部；
   * 首页 ConversationView 等有自身滚动逻辑的场景需置 true，
   * 否则回复中会撑出接近整屏的空白（表现为白屏）。
   */
  disableScrollAnchor?: boolean;
  /**
   * 外部指定的「正在回复」状态，优先级高于 store 推导，向下透传给 LangGraphChatMessage。
   * 用于 chatStore.history 中尚无该会话时无法通过 store 判定回复态的场景。
   */
  isReplyingOverride?: boolean;
  /**
   * 系统级异常提醒（网络中断、无法获取 hidata 数据等）。
   * 仅本次 SSE 链路失败时由 useSSEChat 写入，历史记录不带该字段。
   */
  systemAlert?: SystemAlertData;
  /** 自定义点赞/点踩处理，透传给 LangGraphChatMessage；不传沿用 chatStore.toggleLike */
  likeHandler?: (isLike: string) => void;
  /** 是否显示复制按钮，默认不显示 */
  showCopy?: boolean;
}>();

/** 统一的回复态：外部覆盖优先，否则回退 store 推导 */
const isReplyingState = computed(() =>
  props.isReplyingOverride !== undefined
    ? props.isReplyingOverride
    : getReplying(props.uuid) === props.requestId,
);

// 卡片背景仅在我的报告问答区启用
const showCardStyle = computed(() => props.source === MESSAGE_SOURCE.REPORT);

// 系统提醒：本条回答流式结束后才展示，避免重连过程中闪现
const showSystemAlert = computed(() => !!props.systemAlert && !isReplyingState.value);

// Emits
const emit = defineEmits<{
  (e: 'resume', value: unknown): void;
  (e: 'showMore', index: number): void;
  (e: 'showFeedBack'): void;
  (e: 're-generate'): void;
  (e: 'update-answer', uuid: string, requestId: string, params: { selectedExtendedMetrics: unknown[] }): void;
  (e: 'submit', params: { content: string; skills?: string[] }, type: number): void;
}>();

// 处理恢复
const handleResume = (value: unknown) => {
  emit('resume', value);
};

// 事件转发
const handleShowMore = (index: number) => {
  emit('showMore', index);
};

const handleShowFeedBack = () => {
  emit('showFeedBack');
};

const handleReGenerate = () => {
  emit('re-generate');
};

// 系统提醒的操作按钮（重试）：复用重新生成链路，原样重发上一次问题
const handleSystemAlertAction = () => {
  emit('re-generate');
};
// 猜你想问：本条回答流式结束且有推荐问题才展示
const showGuessQuestions = computed(() => !!props.guessQuestions?.length && !isReplyingState.value);
/**
 * 是否为链路异常时合成的错误消息
 *
 * 这类消息由 langgraphSse / useSSEChat 借 type='ai' 合成以走通渲染管线，
 * 已有 systemAlert 时错误文案由提醒承载，气泡里需剔除避免重复展示。
 */
const isSyntheticErrorMessage = (msg: ProcessedMessage): boolean =>
  !!msg.message.id?.startsWith(SYSTEM_ERROR_MESSAGE_ID_PREFIX);

// 过滤掉用户消息，只渲染 AI 回复，并合并重复的工具调用
const aiMessages = computed(() => {
  const aiMsgs = (props.processedMessages || [])
    .filter((msg: ProcessedMessage) => msg.message.type === 'ai' || msg.message.type === 'AIMessageChunk')
    .filter((msg: ProcessedMessage) => !(props.systemAlert && isSyntheticErrorMessage(msg)));

  // 如果只有一条消息，直接返回
  if (aiMsgs.length <= 1) {
    return aiMsgs;
  }

  // 合并多条 AI 消息，去重工具调用和内容
  const seenToolCallIds = new Set<string>();
  const mergedToolCalls: any[] = [];
  /** 已合并的去重文本片段 */
  const seenContents = new Set<string>();
  const contentParts: string[] = [];
  let mergedMessage = aiMsgs[0];

  for (const msg of aiMsgs) {
    for (const tc of msg.toolCalls) {
      if (!seenToolCallIds.has(tc.id)) {
        seenToolCallIds.add(tc.id);
        mergedToolCalls.push(tc);
      }
    }
    // 合并消息内容：只保留最长的 AI 文本（避免流式累积 vs values 快照短暂重复）
    const content = msg.message.content;
    if (content && typeof content === 'string' && content.trim()) {
      const trimmed = content.trim();
      if (contentParts.length === 0) {
        contentParts.push(content);
        seenContents.add(trimmed);
      } else {
        // 比较长度：保留更长的
        const existingTrimmed = [...seenContents][0] || '';
        if (trimmed.length > existingTrimmed.length) {
          contentParts.splice(0, contentParts.length, content);
          seenContents.clear();
          seenContents.add(trimmed);
        }
        // 更短或等长的直接跳过
      }
    }
  }

  const finalContent = contentParts.length > 0 ? contentParts.join('\n') : (mergedMessage.message.content || '');

  return [
    {
      ...mergedMessage,
      message: {
        ...mergedMessage.message,
        content: finalContent,
      },
      toolCalls: mergedToolCalls,
      showAvatar: true,
      isReport: aiMsgs.some((msg) => msg.isReport),
    },
  ];
});
</script>

<template>
  <!-- 外层透明容器：仅负责回复中的滚动锚定占位 -->
  <div
    class="answer-langgraph"
    :style="{
      minHeight: !props.disableScrollAnchor && isReplyingState ? minHeightStyle : undefined,
    }"
  >
    <!-- 内层容器：按来源场景叠加卡片背景，高度随内容自适应 -->
    <div :class="{ 'answer-langgraph__card': showCardStyle }">
      <!-- 渲染处理后的消息 - 只渲染 AI 消息 -->
      <LangGraphChatMessage
        v-for="(processedMsg, index) in aiMessages"
        :key="`ai-answer-${index}`"
        :message="processedMsg.message"
        :tool-calls="processedMsg.toolCalls"
        :is-loading="loading && index === aiMessages.length - 1"
        :action-requests-map="actionRequestsMap"
        :review-configs-map="reviewConfigsMap"
        :uuid="uuid"
        :request-id="requestId"
        :is-report="processedMsg.isReport || contentType === 'report'"
        :extend="extend"
        :is-like="isLike"
        :is-replying-override="isReplyingOverride"
        :elapsed-seconds="elapsedSeconds"
        :create-date="createDate"
        :like-handler="likeHandler"
        :show-copy="showCopy"
        @resume="handleResume"
        @showMore="handleShowMore"
        @showFeedBack="handleShowFeedBack"
        @re-generate="handleReGenerate"
        @update-answer="(uuid, requestId, params) => emit('update-answer', uuid, requestId, params)"
      >
        <!-- 操作栏上方扩展区：只透传给最后一条 AI 消息 -->
        <template v-if="index === aiMessages.length - 1" #before-actions>
          <slot name="before-actions" />
        </template>
      </LangGraphChatMessage>

      <!--
        系统级异常提醒：网络中断走「带按钮」形态（重试复用重新生成），
        取数失败走「无操作按钮」形态，提示用户重新发起对话。
      -->
      <SystemAlert
        v-if="showSystemAlert && systemAlert"
        :level="systemAlert.level"
        :title="systemAlert.title"
        :description="systemAlert.description"
        :action-text="systemAlert.actionText"
        @action="handleSystemAlertAction"
      />

      <!-- 猜你想问推荐问题 -->
      <GuessQuestions
        v-if="showGuessQuestions"
        :questions="guessQuestions || []"
        :uuid="uuid"
        @submit="(payload, type) => emit('submit', payload, type)"
      />

      <!--
        首帧前的中间态：AI 消息还没到，用「任务思考中」折叠框占位，
        保持与后续思考面板一致的视觉，不再用绿点 Loading。
      -->
      <CollapsibleProcess
        v-if="aiMessages.length === 0 && isReplyingState"
        :title="t('home.thinkingInProgress')"
        :thinking="true"
      />
    </div>
  </div>
</template>

<style lang="less" scoped>
.answer-langgraph {
  width: 100%;
}

.answer-langgraph__card {
  background: #f0f2f5;
  padding: 10px;
  border-radius: 8px;
}

</style>
