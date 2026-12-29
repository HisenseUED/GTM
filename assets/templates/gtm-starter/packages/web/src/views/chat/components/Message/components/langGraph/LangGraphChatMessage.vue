<script lang="ts" setup>
/**
 * LangGraphChatMessage 组件
 *
 * 渲染单条 LangGraph 消息，支持：
 * - 用户消息：纯文本
 * - AI 消息：Markdown + 工具调用 + SubAgent + cosmic-bi
 */
import { computed, ref, watch } from 'vue';
import type { LangGraphMessage, ToolCall, ActionRequest, ReviewConfig } from '@chatbi/shared/types/langgraph';
import { extractStringFromMessageContent } from '@chatbi/shared/utils/dataResolve/langgraphUtils';
import LangGraphToolCallBox from '@chatbi/shared/components/LangGraphToolCallBox/index.vue';
import CollapsibleProcess from '@chatbi/shared/components/CollapsibleProcess/index.vue';
import CosmicBiData from '@/views/components/CosmicBiData.vue';
import MarkdownContent from '@chatbi/shared/components/MarkdownContent/index.vue';
import { t } from '@chatbi/shared/locales';
import AutoResizeTextarea from '@/views/components/AutoResizeTextarea.vue';
import DataRefLoading from './DataRefLoading.vue';
import LazyVisible from '@chatbi/shared/components/LazyVisible/index.vue';
import { NButton, NIcon } from 'naive-ui';
import { saveReport } from '@chatbi/shared/api/finance';
import { useMessage } from 'naive-ui';
import { useChat } from '@/views/chat/hooks/useChat';
import Operations from '@/components/common/Operations/index.vue';
import { useChatStore } from '@chatbi/shared/store/modules/chat/index';
import { useDataRefLoader } from '@chatbi/shared/utils/dataResolve/useDataRefLoader';
import { copyToClip } from '@chatbi/shared/utils/copy';
import { formatAnswerTime } from '@chatbi/shared/utils/functions/index';
import { GTM_REPORT_FILE_PREFIX, GTM_TIPS } from '@chatbi/shared/constants/gtm';
import { exportMarkdownToDocx } from '@chatbi/shared/utils/gtm-docx';
const ms = useMessage();

const { getReplying } = useChat();

const message = useMessage();
const chatStore = useChatStore();
// Props
const props = defineProps<{
  message: LangGraphMessage;
  toolCalls: ToolCall[];
  subAgentToolCalls?: Record<string, ToolCall[]>;
  isLoading?: boolean;
  actionRequestsMap?: Record<string, ActionRequest>;
  reviewConfigsMap?: Record<string, ReviewConfig>;
  uuid: string; // 用于 CosmicBiData 组件
  requestId: string;
  isReport?: boolean;
  extend?: Chat.Extend;
  isLike?: string | null;
  /**
   * 外部指定的「正在回复」状态，优先级高于 store 推导。
   * 用于 chatStore.history 中尚无该会话（如首页新建会话）时，
   * updateReplyingByUuid 写入会被丢弃、无法通过 store 判定回复态的场景。
   * 不传则沿用原有 store 判定，chat 页行为不变。
   */
  isReplyingOverride?: boolean;
  /** 本次问答总耗时（秒），来自 SSE end 事件 */
  elapsedSeconds?: number;
  /** 回答生成时间：历史记录取接口 createDate，新对话取发起时刻 */
  createDate?: string | number;
  /**
   * 自定义点赞/点踩处理（'1' 有用 / '0' 无用 / '' 取消）。
   * 传入时替代默认的 chatStore.toggleLike，供非 ChatBI 后端（如 GTM）接入自己的反馈接口；不传行为不变。
   */
  likeHandler?: (isLike: string) => void;
  /** 是否显示复制按钮，默认不显示（与原有 chat 页一致） */
  showCopy?: boolean;
}>();
// Emits
const emit = defineEmits<{
  (e: 'resume', value: unknown): void;
  (e: 'showMore', index: number): void;
  (e: 'showFeedBack'): void;
  (e: 're-generate'): void;
  (e: 'update-answer', uuid: string, requestId: string, params: { selectedExtendedMetrics: unknown[] }): void;
}>();

// 事件转发
const handleShowMore = (index: number) => {
  emit('showMore', index);
};

// 是否为用户消息
const isUser = computed(() => props.message.type === 'human');

// 提取消息文本内容
const messageContent = computed(() => extractStringFromMessageContent(props.message));

// 可编辑副本：流式更新时同步，编辑时独立修改
const editableContent = ref(messageContent.value);
watch(messageContent, (val: string) => {
  if (!isEditing.value) {
    editableContent.value = val;
  }
});

// 判断是否有内容
const hasContent = computed(() => !!messageContent.value);

// 判断是否有工具调用
const hasToolCalls = computed(() => props.toolCalls.length > 0);

// <data-ref> 内联图表渲染：load 由 LazyVisible 在图表进入视口时调用，避免历史会话一次打满并发
const { segments, load: loadChartData } = useDataRefLoader(messageContent);

/** 图表占位高度：对齐 setChartHeight 对 bar/line 的取值，减少数据到达后的高度跳变 */
const CHART_PLACEHOLDER_HEIGHT = '320px';

const showReportFooter = computed(() => {
  //报告，问答结束，有报告文本（图表已内嵌在 content 中）
  return props.isReport && !isReplying.value && hasContent.value;
});

// 常规工具调用（排除 task 和 subagent 拥有的）- 并去重
const regularToolCalls = computed(() => {
  const nonTaskCalls = props.toolCalls.filter((tc) => tc.name !== 'task' && tc.status !== 'canceled' && tc.name !== 'canceled' && tc.display_name !== 'canceled');

  // 去重：按 id 去重
  const seenIds = new Set<string>();
  const uniqueById = nonTaskCalls.filter((tc) => {
    if (seenIds.has(tc.id)) {
      return false;
    }
    seenIds.add(tc.id);
    return true;
  });

  if (!props.subAgentToolCalls || Object.keys(props.subAgentToolCalls).length === 0) {
    return uniqueById;
  }

  const subAgentToolCallIds = new Set<string>();
  for (const calls of Object.values(props.subAgentToolCalls)) {
    for (const tc of calls) {
      subAgentToolCallIds.add(tc.id);
    }
  }

  return uniqueById.filter((tc) => !subAgentToolCallIds.has(tc.id));
});

const handleResume = (value: unknown) => {
  emit('resume', value);
};

/**
 * 透传图表内的「更新回答」事件。
 * 提到 script 里显式声明参数类型：CosmicBiData 用数组式 defineEmits，
 * 模板内联箭头函数的参数会被推导成隐式 any。
 */
const handleUpdateAnswer = (
  chartUuid: string,
  chartRequestId: string,
  params: { selectedExtendedMetrics: unknown[] },
): void => {
  emit('update-answer', chartUuid, chartRequestId, params);
};

const confirmDisabled = ref(props.extend?.isReportSaved || false);
const editable = computed(() => props.isReport && !isReplying.value && !props.extend?.isReportSaved);
const confirmLoading = ref(false);
const handleConfirm = () => {
  const data = {
    requestId: props.requestId,
    sessionId: props.uuid,
    reportContent: editableContent.value,
    chatData: [],
  };
  confirmDisabled.value = true;
  confirmLoading.value = true;
  saveReport(data).then((res: { code?: number }) => {
    console.log('saveReport', res);
    confirmLoading.value = false;
    if (res.code === 200) {
      message.success('保存成功');
      confirmDisabled.value = true;
    } else {
      confirmDisabled.value = false;
      message.error('保存失败');
    }
  });
};
const isEditing = ref<boolean>(false);
// 优先采用外部传入的回复态（store 中无该会话时更可靠），否则回退到 store 推导
const isReplying = computed(() =>
  props.isReplyingOverride !== undefined ? props.isReplyingOverride : getReplying(props.uuid) === props.requestId,
);
//点赞、点踩、重发、复制、反馈
//点赞、踩
const changeLikeStatus = (status: String) => {
  // 外部传入处理函数时走外部逻辑（GTM 等非 ChatBI 后端）
  if (props.likeHandler) {
    props.likeHandler(status as string);
    return;
  }
  chatStore.toggleLike({
    isLike: status as string,
    sessionId: props.uuid,
    requestId: props.requestId,
  });
};
const copyAnswer = async () => {
  try {
    await copyToClip(messageContent.value || '');
    ms.success('复制成功');
  } catch {
    ms.error('复制失败');
  }
};
const reGenerate = () => {
  emit('re-generate');
};
const handleFeedBack = () => {
  emit('showFeedBack');
};
/** 生成报告：前端将 AI 回答导出为 Word（.docx）并下载 */
const handleReport = () => {
  const content = (messageContent.value || '').trim();
  if (!content) {
    message.warning(GTM_TIPS.reportEmpty);
    return;
  }
  try {
    exportMarkdownToDocx(content, GTM_REPORT_FILE_PREFIX);
    message.info(GTM_TIPS.reportGenerating);
  } catch (error) {
    message.error(GTM_TIPS.reportFailed);
  }
};
/** 操作区时间文案：无有效时间时为空串，不渲染分隔线与时间 */
const answerTimeText = computed(() => formatAnswerTime(props.createDate, t('home.answerTimeFormat')));


// 思考面板是否出现过：流式中工具调用可能短暂为空，锁存后不再卸载面板，避免展开状态被重置
const hasProcessPanel = ref(hasToolCalls.value && regularToolCalls.value.length > 0);
watch(
  () => hasToolCalls.value && regularToolCalls.value.length > 0,
  (val) => {
    if (val) {
      hasProcessPanel.value = true;
    }
  },
);

/**
 * 思考过程两态（对齐数字化门店问答）
 *
 * - 任务思考中：本轮回复进行中（含最终回答流式输出期间）
 * - 已完成思考：本轮回复结束，面板自动收起
 */
const isThinking = computed(() => isReplying.value);
/** 本轮 SSE 对话是否已结束 */
const isFinished = computed(() => !isReplying.value);
/** 思考过程标题 */
const processTitle = computed(() => (isThinking.value ? t('home.thinkingInProgress') : t('home.thinkingComplete')));
</script>

<template>
  <div class="lg-chat-msg lg-chat-msg-assistant">
    <!-- Message Content -->
    <div class="lg-chat-msg-content">
      <!-- 工具调用 - 可折叠 -->
      <CollapsibleProcess
        v-if="hasProcessPanel"
        :thinking="isThinking"
        :finished="isFinished"
        :title="processTitle"
      >
        <div v-for="toolCall in regularToolCalls" :key="toolCall.id" class="lg-tool-call-item">
          <!-- AI 中间思考文本 -->
          <div v-if="toolCall.textBefore" class="lg-step-thinking">
            <SvgImg name="ico-success" class="step-icon" :size="16" />
            <div class="step-text">
              <MarkdownContent :content="toolCall.textBefore" :backcolor="false" />
            </div>
          </div>
          <LangGraphToolCallBox
            :tool-call="toolCall"
            :action-request="toolCall.status === 'interrupted' ? actionRequestsMap?.[toolCall.name] : undefined"
            :review-config="toolCall.status === 'interrupted' ? reviewConfigsMap?.[toolCall.name] : undefined"
            :is-loading="isLoading"
            @resume="handleResume"
          />
        </div>
      </CollapsibleProcess>
      <!-- 消息文本内容 -->
      <div v-if="hasContent" class="lg-msg-text">
        <p v-if="isUser">{{ messageContent }}</p>
        <div v-else>
          <div v-if="editable" class="lg-edit-button">
            <n-button text :focusable="false" size="small" @click="isEditing = !isEditing">
              <SvgImg v-show="!isEditing" name="ico-edit" :size="18" />
              <SvgImg v-show="isEditing" name="ico-eyeOutline" :size="18" />
            </n-button>
          </div>
          <!-- 编辑模式：整体 textarea -->
          <AutoResizeTextarea v-if="isEditing" v-model="editableContent" />
          <!-- 非编辑模式：分段渲染（<data-ref> 内联图表） -->
          <template v-else>
            <template v-for="segment in segments">
              <MarkdownContent
                v-if="segment.type === 'text'"
                :key="'text-' + segment.key"
                :content="segment.content"
                :backcolor="false"
              />
              <!--
                图表段懒挂载：进入视口（含 300px 预加载区）才请求数据并 init echarts，
                视口外的由 lazyMountScheduler 在首屏之后串行预热，滚到时已就绪。
                activateTask 返回 Promise，调度器据此串行推进，避免多次 echarts.init
                挤在一起形成长任务、把页面滚动卡住。
                流式回复中的图表走 eager，本轮只有一条消息在渲染，直接挂载更稳。
              -->
              <LazyVisible
                v-else
                :key="'chart-' + segment.key"
                :min-height="CHART_PLACEHOLDER_HEIGHT"
                :eager="isReplying"
                :activate-task="() => loadChartData(segment.id)"
              >
                <template #placeholder>
                  <DataRefLoading :title="segment.title" />
                </template>
                <CosmicBiData
                  v-if="segment.state.status === 'success'"
                  :data="segment.state.data"
                  :uuid="uuid || ''"
                  :chatIndex="0"
                  :displayType="isReport ? 'operate' : ''"
                  :show-sql="!isReport"
                  @showMore="handleShowMore"
                  @showFeedBack="handleFeedBack"
                  @update-answer="handleUpdateAnswer"
                />
                <NoData v-else-if="segment.state.status === 'error'" :text="segment.title || '图表加载失败'" />
                <DataRefLoading v-else :title="segment.title" />
              </LazyVisible>
            </template>
          </template>
        </div>
      </div>

    </div>
    <div v-if="showReportFooter" class="report-footer">
      <n-button
        class="save-button"
        type="primary"
        :loading="confirmLoading"
        :disabled="confirmDisabled"
        @click="handleConfirm"
      >
        <n-icon v-if="!confirmLoading"> <SvgImg name="ico-right" :size="16" /></n-icon>
        &nbsp;保存到我的报告
      </n-button>
    </div>
    <!-- 操作栏上方扩展区（如猜你想问、AI 生成提示），由上层通过插槽注入 -->
    <slot name="before-actions" />
    <div v-if="!isReplying && !isLoading && hasContent" class="operation-container">
      <Operations
        :isLike="isLike || ''"
        :show-regenerate="false"
        :show-copy="!!showCopy"
        @change="changeLikeStatus"
        @copy="copyAnswer"
        @re-generate="reGenerate"
        @feedback="handleFeedBack"
        @report="handleReport"
      />
      <!-- 回答时间：历史记录取 createDate，新对话取本次发起时刻 -->
      <span v-if="answerTimeText" class="answer-time">{{ answerTimeText }}</span>
    </div>
  </div>
</template>

<style lang="less" scoped>
// 回答各区块间距 12（Figma 67:29907）
.lg-chat-msg {
  .flex-auto(column,flex-start,flex-start,12px);
  width: 100%;

  // 正文（Figma markdown）：无卡片底色，15px / 行高 24 / #262626
  &.lg-chat-msg-assistant {
    .lg-msg-text {
      --md-text-color: #262626;
      --md-font-size: 15px;
      --md-line-height: 24px;

      margin-top: 12px;
      width: 100%;
    }
  }
}

.lg-chat-msg-content {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  flex: 1;
  min-width: 0;
  width: 100%;
}

.lg-msg-text {
  line-height: 1.6;
  word-break: break-word;
  overflow-wrap: break-word;
  white-space: pre-wrap;
  max-width: 100%;
  font-size: 15px;
  p {
    margin: 0;
  }
}

// 首个区块即正文（无思考过程）时不留顶部间距
.lg-chat-msg-content > .lg-msg-text:first-child {
  margin-top: 0;
}
.lg-edit-button {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  padding: 8px;
}
.lg-tool-calls {
  width: 100%;
}

.lg-tool-call-item {
  margin-bottom: 8px;
  position: relative;
  z-index: 0; // 建立堆叠上下文，使 ::before 的 z-index:-1 不会逃逸到父元素背景后面
  &:last-child {
    margin-bottom: 0;
  }
  // 贯穿虚线：从顶部到底部（含间距），z-index: -1 让虚线在内容下方
  &::before {
    content: '';
    position: absolute;
    left: 12px; // 4px padding + 8px icon半径
    top: 0;
    bottom: -8px;
    border-left: 1px dashed #d1d5db;
    z-index: -1;
  }
  // 首项：虚线从图标中心开始（10px padding-top + 8px icon半径）
  &:first-child::before {
    top: 18px;
  }
  // 末项：虚线停到最后一个 toolBox 图标中心（距底部 10px padding + 8px icon半径 = 18px）
  &:last-child::before {
    bottom: auto;
    height: calc(100% - 18px);
  }
  // 唯一项：不显示虚线
  &:only-child::before {
    display: none;
  }
}

// 图标背景遮罩：SVG 的 evenodd 填充使对勾区域透明，
// 需要给图标加实心背景挡住下方虚线（样式移至非scoped块）

// toolBox header 遮罩（样式移至非scoped块）

.lg-step-thinking {
  // background: #ffffff;
  // border-left: 3px solid #f59e0b;
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 0 4px;
  margin-bottom: 8px;
  border-radius: 0 8px 8px 0;
  font-size: 13px;
  color: #92400e;
  word-break: break-word;
  overflow-wrap: break-word;
  white-space: pre-wrap;
  width: 100%;
  box-sizing: border-box;

  .step-icon {
    flex-shrink: 0;
    position: relative;
    z-index: 1;
    background-color: #ffffff;
    border-radius: 50%;
    margin-top: 4px;
  }
  .step-text {
    flex: 1;
    min-width: 0;
  }
}

.lg-subagents {
  width: 100%;
  margin-top: 12px;
}

.lg-subagent-item {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  margin-bottom: 8px;
  overflow: hidden;
}

.lg-subagent-header {
  display: flex;
  align-items: center;
  width: 100%;
  padding: 10px 14px;
  background: transparent;
  border: none;
  cursor: pointer;
  text-align: left;
  font-size: 13px;

  &:hover {
    background: #f1f5f9;
  }
}

.lg-subagent-icon {
  margin-right: 8px;
  font-size: 14px;
}

.lg-subagent-name {
  flex: 1;
  font-weight: 500;
  color: #334155;
}

.lg-tool-count {
  font-weight: normal;
  color: #64748b;
  margin-left: 4px;
}

.lg-subagent-status {
  margin: 0 8px;

  .lg-icon-success {
    color: @hisense-green;
  }
  .lg-icon-error {
    color: @delete-color;
  }
  .lg-icon-pending {
    color: #faad14;
  }
}

.lg-subagent-expand {
  color: @common-gray;
  font-size: 10px;
}

.lg-subagent-content {
  padding: 0 14px 14px;
  border-top: 1px solid @common-gray;
  word-break: break-word;
  overflow-wrap: break-word;
}

.lg-subagent-section {
  margin-top: 12px;
}

.lg-subagent-tools {
  margin-top: 12px;
}

.lg-subagent-tool {
  margin-bottom: 8px;
}

.lg-subagent-thinking {
  background: #fefce8;
  padding: 6px 10px;
  border-radius: 6px;
  font-size: 12px;
  margin-bottom: 6px;
  word-break: break-word;
  overflow-wrap: break-word;
  white-space: pre-wrap;
}

// 操作区时间：左侧竖线分隔符 + 弱化文字
// 回答时间（Figma footer）：紧跟操作按钮，14px / 行高 20 / text-3
.answer-time {
  font-size: 14px;
  line-height: 20px;
  color: @text-3;
}

.lg-section-label {
  font-size: 11px;
  font-weight: 600;
  color: @text-color-light;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin: 0 0 8px 0;
}
.report-footer {
  display: flex;
  justify-content: flex-end;
  padding: 8px 16px;
  background-color: #ffffff;
  width: 100%;
  margin-top: -8px;
  // height: 40px;
  border-radius: 0px 0px 8px 8px;
  // .save-button {
  //   height: 24px;
  //   font-size: 12px;
  // }
}
</style>

<style lang="less">
// 非 scoped 块：用于穿透子组件样式
// 用父级 .lg-chat-msg 限定作用域，防止样式泄漏
.lg-chat-msg .lg-tool-call-item .lg-expanded .lg-tool-header {
  position: relative;
  z-index: 1;
  background-color: #ffffff;
}
// 底部操作栏（Figma footer）：靠左，按钮与时间间距 10
.operation-container {
  width: 100%;
  .flex-auto(row,flex-start,center,10px);
}
</style>
