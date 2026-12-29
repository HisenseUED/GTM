/*
 * @Description: GTM 问答组合逻辑（对齐 ChatBI useQaChat 的 LangGraph 模式）
 *   - 消息结构使用 Chat.Chat，回答由 ChatBI AnswerLangGraph 渲染（思考过程 / 子智能体 / Markdown / 猜你想问）
 *   - 流式帧经 LangGraphState + handleLangGraphMessage + serializeLangGraphData 统一解析
 *   - GTM 补充：30s 无增量超时、失败重试（≤3 次）、停止保留已生成内容、历史会话恢复、点赞与反馈
 */
import { computed, onBeforeUnmount, ref } from 'vue';
import { v4 as uuidv4 } from 'uuid';
import { askStreamApi, createSessionApi, getSessionDetailApi, submitFeedbackApi } from '../../api/gtm';
import { USE_GTM_CHAT_MOCK } from '../../api/gtm/request';
import { detectErrorScenario, genTraceId } from '../../constants/gtm-errors';
import type { GtmErrorAction, IGtmErrorScenario } from '../../constants/gtm-errors';
import type { IGtmFileBrief } from '../../types/gtm-files';
import { CHAT_LIMITS, GTM_TIPS } from '../../constants/gtm';
import type { ProcessedMessage } from '../../types/langgraph';
import type { IChatHistoryMessage, ILangGraphFrame } from '../../types/gtm';
import type { IClarifyCandidate } from '../../types/gtm-data';
import { buildResolvedText, detectClarify, routeReply } from '../../utils/gtm-data/clarify';
import { buildDemoDataResult } from '../../utils/gtm-data/demo-data';
import { LangGraphState, handleLangGraphMessage, serializeLangGraphData } from '../../utils/sseRequest/langgraphSse';

/** 回答异常信息（Figma 错误态：提示 + 错误码 / Trace ID） */
export interface IChatErrorInfo {
  message: string;
  detail: string;
  /** 主按钮操作，缺省为重试 */
  action?: GtmErrorAction;
}

/**
 * 由报错场景生成展示用报错信息（错误码 + 新的 Trace ID）
 * @param {IGtmErrorScenario} scenario 场景
 * @returns {IChatErrorInfo} 报错信息
 */
export function buildErrorInfo(scenario: IGtmErrorScenario): IChatErrorInfo {
  return {
    message: scenario.message,
    detail: `${scenario.code}｜Trace ID: ${genTraceId()}`,
    action: scenario.action,
  };
}

/** AI 服务超时提示 */
const TIMEOUT_TIP = 'AI 服务繁忙，请稍后重试或换个问法';

/**
 * 是否包含 AI 内容（思考过程 / 工具调用 / 正文）
 * @param {ProcessedMessage[]} list 处理后的消息
 * @returns {boolean} 是否有 AI 内容
 */
function hasAiContent(list: ProcessedMessage[] | undefined): boolean {
  return (list || []).some((item) => item.message.type === 'ai' || item.message.type === 'AIMessageChunk');
}

/**
 * 构建问答消息对（用户问题 + AI 占位）
 * @param {string} requestId 请求 ID
 * @param {string} question 问题
 * @param {number} createdAt 时间
 * @returns {[Chat.Chat, Chat.Chat]} 消息对
 */
function createTurn(requestId: string, question: string, createdAt: number): [Chat.Chat, Chat.Chat] {
  const base = {
    dateTime: new Date(createdAt).toLocaleString(),
    requestId,
    error: false,
    conversationOptions: null,
    requestOptions: { prompt: question, options: null },
  };
  return [
    // 用户消息也记录发起时间，用于气泡下方展示
    { ...base, text: question, type: '0', inversion: true, createDate: createdAt },
    {
      ...base,
      text: '',
      type: '1',
      inversion: false,
      loading: true,
      processedMessages: [],
      createDate: createdAt,
      isLike: '',
    },
  ];
}

/**
 * 历史消息 → Chat.Chat（回答以 values 快照重放，走同一渲染管线）
 * @param {IChatHistoryMessage[]} list 历史消息
 * @returns {Chat.Chat[]} 消息
 */
function restoreMessages(list: IChatHistoryMessage[]): Chat.Chat[] {
  const result: Chat.Chat[] = [];
  list.forEach((item) => {
    if (item.role === 'user') {
      const [user] = createTurn(item.requestId, item.content, item.createdAt);
      result.push(user);
      return;
    }
    const state = new LangGraphState();
    const processed = state.handleEvent('values', { messages: item.langGraphMessages });
    const serialized = processed ? serializeLangGraphData(processed) : null;
    const question = result[result.length - 1]?.text || '';
    const [, answer] = createTurn(item.requestId, question, item.createdAt);
    result.push({
      ...answer,
      loading: false,
      processedMessages: serialized?.processedMessages || [],
      guessQuestions: item.guessQuestions || [],
      elapsedSeconds: item.elapsedSeconds,
      isLike: item.isLike || '',
      // 演示对话：历史回答同样带数据结果
      // 演示说明会话（异常场景 / 模糊追问）只展示说明文字，不附带数据结果
      dataResult: USE_GTM_CHAT_MOCK && !item.requestId.startsWith('S-ERR-DEMO') && !item.requestId.startsWith('S-CLARIFY-DEMO') ? buildDemoDataResult(question) : undefined,
    });
  });
  return result;
}

export function useGtmQaChat(options?: { onMessage?: () => void }) {
  // 当前会话 ID
  const sessionId = ref('');
  // 当前会话标题（新建对话为空）
  const sessionTitle = ref('');
  // 历史会话原数据截止时间（恢复时展示）
  const dataDeadline = ref(0);
  // 消息列表
  const messages = ref<Chat.Chat[]>([]);
  // 正在回复的 requestId（空串表示空闲）
  const replying = ref('');
  // 会话加载中
  const loading = ref(false);
  // 会话加载错误
  const loadError = ref('');
  // 新会话创建计数（通知侧边栏刷新）
  const sessionCreated = ref(0);
  // 回答异常信息（按 requestId）
  const errors = ref<Record<string, IChatErrorInfo>>({});
  // 被手动停止的回答（按 requestId）
  const stopped = ref<Record<string, boolean>>({});
  // 重试次数（按回答在列表中的位置，requestId 重试后会变化）
  const retryCounts = new Map<number, number>();
  // LangGraph 累积状态（每轮重置）
  const langGraphState = new LangGraphState();
  // 当前流控制器
  let controller: AbortController | null = null;
  // 超时计时器
  let idleTimer: ReturnType<typeof setTimeout> | null = null;

  // 待澄清卡片所在消息的 requestId（空串表示没有待澄清）
  const pendingClarifyId = ref('');
  // 是否正在生成
  const isGenerating = computed(() => !!replying.value);

  onBeforeUnmount(() => {
    abortStream();
  });

  /**
   * 中断流并清理计时器
   */
  function abortStream(): void {
    controller?.abort();
    controller = null;
    if (idleTimer) {
      clearTimeout(idleTimer);
      idleTimer = null;
    }
  }

  /**
   * 查找回答消息下标
   * @param {string} requestId 请求 ID
   * @returns {number} 下标
   */
  function findAnswerIndex(requestId: string): number {
    return messages.value.findIndex((item) => !item.inversion && item.requestId === requestId);
  }

  /**
   * 局部更新回答
   * @param {string} requestId 请求 ID
   * @param {Partial<Chat.Chat>} patch 字段
   */
  function patchAnswer(requestId: string, patch: Partial<Chat.Chat>): void {
    const index = findAnswerIndex(requestId);
    if (index > -1) {
      messages.value[index] = { ...messages.value[index], ...patch };
    }
  }

  /**
   * 结束回复态
   * @param {string} requestId 请求 ID
   */
  function finish(requestId: string): void {
    if (idleTimer) {
      clearTimeout(idleTimer);
      idleTimer = null;
    }
    patchAnswer(requestId, { loading: false });
    if (replying.value === requestId) {
      replying.value = '';
    }
    // 结束后操作栏 / 猜你想问 / 错误态才渲染，通知外部跟随滚动
    options?.onMessage?.();
  }

  /**
   * 标记回答失败（已有 AI 内容时保留内容，仅结束回复态）
   * @param {string} requestId 请求 ID
   * @param {IChatErrorInfo} info 异常信息
   */
  function fail(requestId: string, info: IChatErrorInfo): void {
    const target = messages.value[findAnswerIndex(requestId)];
    if (target && !hasAiContent(target.processedMessages)) {
      errors.value = { ...errors.value, [requestId]: info };
      patchAnswer(requestId, { error: true });
    }
    finish(requestId);
  }

  /**
   * 刷新超时计时器
   * @param {string} requestId 请求 ID
   */
  function touchIdleTimer(requestId: string): void {
    if (idleTimer) {
      clearTimeout(idleTimer);
    }
    idleTimer = setTimeout(() => {
      controller?.abort();
      fail(requestId, { message: TIMEOUT_TIP, detail: '' });
    }, CHAT_LIMITS.timeout);
  }

  /**
   * 处理单帧 LangGraph 数据（与 useQaChat 一致）
   * @param {string} requestId 请求 ID
   * @param {ILangGraphFrame} frame 帧
   */
  function handleFrame(requestId: string, frame: ILangGraphFrame): void {
    touchIdleTimer(requestId);
    const result = handleLangGraphMessage(frame, langGraphState);
    if (!result) {
      return;
    }
    const serialized = serializeLangGraphData(result);
    const hasAi = hasAiContent(serialized.processedMessages);
    patchAnswer(requestId, {
      loading: !hasAi,
      ...(hasAi
        ? {
            processedMessages: serialized.processedMessages,
            interrupt: serialized.interrupt,
            actionRequestsMap: serialized.actionRequestsMap,
            reviewConfigsMap: serialized.reviewConfigsMap,
            guessQuestions: serialized.guessQuestions,
            elapsedSeconds: serialized.elapsedSeconds,
          }
        : {}),
    });
    if (result.isError) {
      fail(requestId, { message: serialized.errorMessage || GTM_TIPS.chatError, detail: '' });
    }
    options?.onMessage?.();
  }

  /**
   * 对指定回答发起流式生成
   * @param {string} requestId 请求 ID
   * @param {string} question 问题
   * @returns {Promise<void>} 完成
   */
  async function stream(requestId: string, question: string): Promise<void> {
    abortStream();
    langGraphState.reset();
    replying.value = requestId;
    controller = new AbortController();
    touchIdleTimer(requestId);
    try {
      await askStreamApi(
        { sessionId: sessionId.value, requestId, question },
        {
          onFrame: (frame) => handleFrame(requestId, frame),
          onClose: () => finish(requestId),
          onError: (error) => {
            const detail = error instanceof Error ? error.message : '';
            const offline = typeof navigator !== 'undefined' && !navigator.onLine;
            fail(requestId, { message: offline ? GTM_TIPS.network : GTM_TIPS.chatError, detail });
          },
        },
        controller.signal,
      );
    } catch (error) {
      // fetch-event-source 抛出的终止错误已在 onError 中处理
    } finally {
      // 演示对话：回答结束后附带数据结果（表格 / 图表）
      if (USE_GTM_CHAT_MOCK && !errors.value[requestId] && !controller?.signal.aborted) {
        patchAnswer(requestId, { dataResult: buildDemoDataResult(question) });
        options?.onMessage?.();
      }
      // 流自然结束但未收到关闭回调时兜底
      if (replying.value === requestId && !controller?.signal.aborted) {
        finish(requestId);
      }
    }
  }

  /**
   * 重置为欢迎态
   */
  function reset(): void {
    abortStream();
    langGraphState.reset();
    sessionId.value = '';
    sessionTitle.value = '';
    dataDeadline.value = 0;
    messages.value = [];
    replying.value = '';
    pendingClarifyId.value = '';
    loadError.value = '';
    errors.value = {};
    stopped.value = {};
    retryCounts.clear();
  }

  /**
   * 加载历史会话
   * @param {string} id 会话 ID
   * @returns {Promise<void>} 完成
   */
  async function loadSession(id: string): Promise<void> {
    reset();
    loading.value = true;
    try {
      const detail = await getSessionDetailApi(id);
      sessionId.value = detail.id;
      sessionTitle.value = detail.title;
      dataDeadline.value = detail.dataDeadline;
      messages.value = restoreMessages(detail.messages);
    } catch (error) {
      loadError.value = '加载失败，请重试';
    } finally {
      loading.value = false;
    }
  }

  /**
   * 确保已有会话（首次发送时创建）
   * @param {string} text 首问
   * @returns {Promise<void>} 完成
   */
  async function ensureSession(text: string): Promise<void> {
    if (sessionId.value) {
      return;
    }
    const session = await createSessionApi(text);
    sessionId.value = session.id;
    sessionTitle.value = session.title;
    dataDeadline.value = 0;
    sessionCreated.value += 1;
  }
  /**
   * 更新待澄清卡片状态
   * @param {'submitted' | 'skipped'} state 状态
   * @param {string} label 口径名称
   */
  function closeClarify(state: 'submitted' | 'skipped', label = ''): void {
    const index = messages.value.findIndex((item) => item.requestId === pendingClarifyId.value && !!item.clarify);
    if (index > -1 && messages.value[index].clarify) {
      messages.value[index] = {
        ...messages.value[index],
        clarify: { ...(messages.value[index].clarify as NonNullable<Chat.Chat['clarify']>), state, label },
      };
    }
    pendingClarifyId.value = '';
  }
  /**
   * 点击澄清卡候选：等同选中该指标，自动继续原问题
   * @param {IClarifyCandidate} candidate 候选
   * @returns {Promise<void>} 完成
   */
  async function resolveClarify(candidate: IClarifyCandidate): Promise<void> {
    const target = messages.value.find((item) => item.requestId === pendingClarifyId.value && !!item.clarify);
    if (!target?.clarify || isGenerating.value) {
      return;
    }
    const question = buildResolvedText(target.clarify.card.originalText, candidate.label);
    closeClarify('submitted', candidate.label);
    const requestId = uuidv4();
    messages.value.push(createTurn(requestId, question, Date.now())[1]);
    await stream(requestId, question);
  }
  /**
   * 发送问题（生成中不允许发送）。
   *  演示对话下支持模糊指标追问：命中模糊词先插入澄清卡；卡片待处理时，下一条输入先做意图路由
   * @param {string} question 问题
   * @param {IGtmFileBrief[]} [attachments] 附带文件
   * @returns {Promise<void>} 完成
   */
  async function send(question: string, attachments?: IGtmFileBrief[]): Promise<void> {
    const text = question.trim();
    if (!text || isGenerating.value) {
      return;
    }
    await ensureSession(text);
    let askText = text;
    if (USE_GTM_CHAT_MOCK) {
      const pending = messages.value.find((item) => item.requestId === pendingClarifyId.value && !!item.clarify);
      if (pending?.clarify) {
        // 待澄清：命中选项 / 命中新口径 / 切换新问题
        const route = routeReply(text, pending.clarify.card);
        if (route.type === 'option') {
          closeClarify('submitted', route.candidate.label);
          askText = route.resolvedText;
        } else if (route.type === 'new-metric') {
          closeClarify('skipped');
          askText = route.resolvedText;
        } else {
          closeClarify('skipped');
        }
      } else {
        const detect = detectErrorScenario(text) ? ({ kind: 'direct' } as const) : detectClarify(text);
        if (detect.kind === 'clarify') {
          const clarifyId = uuidv4();
          const [user, answer] = createTurn(clarifyId, text, Date.now());
          messages.value.push(user, { ...answer, loading: false, clarify: { card: detect.card, state: 'pending' } });
          pendingClarifyId.value = clarifyId;
          options?.onMessage?.();
          return;
        }
      }
    }
    const requestId = uuidv4();
    const turn = createTurn(requestId, text, Date.now());
    if (attachments?.length) {
      turn[0].attachments = attachments;
    }
    messages.value.push(...turn);
    const scenario = USE_GTM_CHAT_MOCK ? detectErrorScenario(text) : undefined;
    if (scenario) {
      // 演示异常：直接置为失败态
      replying.value = requestId;
      fail(requestId, buildErrorInfo(scenario));
      options?.onMessage?.();
      return;
    }
    await stream(requestId, askText);
  }
  /**
   * 停止生成：保留已生成内容
   */
  function stop(): void {
    const requestId = replying.value;
    if (!requestId) {
      return;
    }
    abortStream();
    stopped.value = { ...stopped.value, [requestId]: true };
    finish(requestId);
  }

  /**
   * 重试失败回答（仅重发该问题，连续失败 3 次后停止）
   * @param {string} requestId 失败回答的请求 ID
   * @returns {Promise<boolean>} 是否发起了重试
   */
  async function retry(requestId: string): Promise<boolean> {
    const index = findAnswerIndex(requestId);
    if (index < 0 || isGenerating.value) {
      return false;
    }
    const count = (retryCounts.get(index) || 0) + 1;
    if (count > CHAT_LIMITS.maxRetry) {
      errors.value = { ...errors.value, [requestId]: { message: GTM_TIPS.retryLimit, detail: '' } };
      return false;
    }
    retryCounts.set(index, count);
    const question = messages.value[index].requestOptions.prompt;
    const nextId = uuidv4();
    const { [requestId]: _removed, ...rest } = errors.value;
    errors.value = rest;
    // 问答对共用新的 requestId
    messages.value[index - 1] = { ...messages.value[index - 1], requestId: nextId };
    messages.value[index] = { ...createTurn(nextId, question, Date.now())[1] };
    await stream(nextId, question);
    return true;
  }

  /**
   * 点赞 / 点踩 / 取消（'1' / '0' / ''）
   * @param {string} requestId 请求 ID
   * @param {string} isLike 状态
   * @returns {Promise<void>} 完成
   */
  async function setLike(requestId: string, isLike: string): Promise<void> {
    const typeMap: Record<string, 'like' | 'dislike' | 'cancel'> = { '1': 'like', '0': 'dislike', '': 'cancel' };
    patchAnswer(requestId, { isLike });
    await submitFeedbackApi({
      requestId,
      sessionId: sessionId.value,
      type: typeMap[isLike] || 'cancel',
      reasons: [],
      remark: '',
    });
  }

  /**
   * 提交反馈原因
   * @param {string} requestId 请求 ID
   * @param {string[]} reasons 原因
   * @param {string} remark 补充说明
   * @returns {Promise<void>} 完成
   */
  async function sendFeedback(requestId: string, reasons: string[], remark: string): Promise<void> {
    await submitFeedbackApi({ requestId, sessionId: sessionId.value, type: 'feedback', reasons, remark });
  }

  return {
    sessionId,
    sessionTitle,
    dataDeadline,
    messages,
    replying,
    loading,
    loadError,
    sessionCreated,
    errors,
    stopped,
    isGenerating,
    reset,
    loadSession,
    send,
    resolveClarify,
    pendingClarifyId,
    stop,
    retry,
    setLike,
    sendFeedback,
  };
}
