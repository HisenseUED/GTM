/**
 * LangGraph SSE 流式处理工具
 *
 * 提供事件处理函数，在 index.vue 的 onMessage 中调用
 * 处理 SSE 事件，返回与组件渲染兼容的数据结构
 */

import { processMessages, parseInterruptToActionRequests } from '../dataResolve/langgraphUtils';
import { resolveElapsedSeconds } from '../functions/index';
import { SYSTEM_ERROR_MESSAGE_ID_PREFIX } from '@chatbi/shared/constants/enum';
import type { LangGraphMessage, ProcessedMessage, InterruptData, ActionRequest, ReviewConfig } from '@chatbi/shared/types/langgraph';

// Debug 开关，控制日志输出
const DEBUG = false;

// 处理后的数据结构
export interface LangGraphProcessedData {
  processedMessages: ProcessedMessage[];
  rawMessages: LangGraphMessage[];
  interrupt?: InterruptData;
  actionRequestsMap?: Map<string, ActionRequest>;
  reviewConfigsMap?: Map<string, ReviewConfig>;
  isError?: boolean;
  /** error 事件下发的原始错误信息，用于构造系统提醒描述 */
  errorMessage?: string;
  guessQuestions?: string[];
  /** 本次问答总耗时（秒），来自 SSE end 事件 */
  elapsedSeconds?: number;
}

/**
 * LangGraph 状态管理类
 * 管理累积的消息、中断状态等
 */
export class LangGraphState {
  private accumulatedMessages: LangGraphMessage[] = [];
  private currentInterrupt: InterruptData | undefined;
  private actionRequestsMap: Map<string, ActionRequest> = new Map();
  private reviewConfigsMap: Map<string, ReviewConfig> = new Map();
  private isReport = false;
  private guessQuestions: string[] = [];
  private elapsedSeconds: number | undefined;

  /**
   * 重置状态（用于新会话）
   */
  reset(): void {
    this.accumulatedMessages = [];
    this.currentInterrupt = undefined;
    this.actionRequestsMap = new Map();
    this.reviewConfigsMap = new Map();
    this.isReport = false;
    this.guessQuestions = [];
    this.elapsedSeconds = undefined;
  }

  /**
   * 获取当前累积的消息
   */
  getMessages(): LangGraphMessage[] {
    return [...this.accumulatedMessages];
  }

  /**
   * 获取当前中断数据
   */
  getInterrupt(): InterruptData | undefined {
    return this.currentInterrupt;
  }

  /**
   * 处理 LangGraph SSE 事件
   * @param eventType 事件类型
   * @param data 事件数据
   * @returns 处理后的数据，如果无需更新则返回 null
   */
  handleEvent(eventType: string, data: unknown): LangGraphProcessedData | null {
    // console.log('[LangGraphSSE] Handling event:', eventType, data);
    try {
      switch (eventType) {
        // case 'messages/partial':
        // case 'messages/complete':
        case 'messages':
          return this.handleMessagesEvent(data as LangGraphMessage[]);
        case 'values':
          return this.handleValuesEvent(data as Record<string, unknown>);
        case 'updates':
          return this.handleUpdatesEvent(data as Record<string, unknown>);
        case 'interrupt':
          return this.handleInterruptEvent(data as InterruptData);
        case 'skill_invoked_notify':
          return this.handleReportEvent(data as Record<string, unknown>);
        case 'guess_questions':
          return this.handleGuessQuestionsEvent(data as Record<string, unknown>);
        case 'end':
          return this.handleEndEvent(data as Record<string, unknown>);
        case 'error':
          return this.handleErrorEvent(data);
        default:
          // 未知事件类型，尝试通用处理
          return this.handleGenericEvent(eventType, data);
      }
    } catch (err) {
      console.error('[LangGraphSSE] Event processing error:', err);
      // 异常兜底：如果事件类型是 error 相关，构造最小错误结果避免 index.vue 丢失 isError
      // 防止 try-catch 吞掉异常后返回 null，导致 SSE 无限重连
      if (eventType === 'error' || eventType.includes('error') || eventType.includes('Error')) {
        const fallbackMessage =
          typeof err === 'object' && err !== null && 'message' in err
            ? (err as { message: string }).message
            : 'Event processing failed';
        const fallbackMsg: LangGraphMessage = {
          id: `${SYSTEM_ERROR_MESSAGE_ID_PREFIX}fallback-${Date.now()}`,
          type: 'ai',
          content: fallbackMessage,
          response_metadata: { finish_reason: 'stop' },
        };
        this.accumulatedMessages.push(fallbackMsg);
        const result = this.buildResult();
        result.isError = true;
        result.errorMessage = fallbackMessage;
        return result;
      }
      return null;
    }
  }

  /**
   * 按 ID 合并消息（已有则全量替换，不存在则追加）
   * 用于 values 事件（节点完成后的全量快照）
   * 注意：保护 tool_calls/response_metadata 字段，快照中为 undefined 时保留已有值
   */
  private mergeMessages(messages: LangGraphMessage[]): void {
    for (const msg of messages) {
      if (!msg || !msg.type || !msg.id) continue;
      const existingIndex = this.accumulatedMessages.findIndex((m) => m.id === msg.id);
      if (existingIndex >= 0) {
        const existing = this.accumulatedMessages[existingIndex];
        this.accumulatedMessages[existingIndex] = {
          ...existing,
          ...msg,
          // 保护 tool_calls：快照中为 undefined 时保留已有累积值，显式空数组 [] 允许覆盖
          tool_calls: msg.tool_calls !== undefined ? msg.tool_calls : existing.tool_calls,
          // 保护 response_metadata：快照中为 undefined 时保留已有值
          response_metadata: msg.response_metadata || existing.response_metadata,
        };
      } else {
        this.accumulatedMessages.push(msg);
      }
    }
  }

  /**
   * 增量合并消息（对 content 做累积拼接，而非覆盖）
   * 用于 messages 事件（token 级增量流，每次只携带新 delta）
   */
  private mergeMessagesIncremental(messages: LangGraphMessage[]): void {
    for (const msg of messages) {
      if (!msg || !msg.type) continue;
      // 没有 id 的 AIMessageChunk：使用合成 id，确保同类型 chunk 累积到同一条消息
      if (!msg.id && (msg.type === 'AIMessageChunk' || msg.type === 'ai')) {
        msg.id = `__streaming_ai_chunk__`;
      }
      if (!msg.id) continue;
      const deltaContent = typeof msg.content === 'string' ? msg.content : '';
      const existingIndex = this.accumulatedMessages.findIndex((m) => m.id === msg.id);
      if (DEBUG) {
        console.log(
          '[LangGraphSSE] mergeIncremental id:',
          msg.id,
          'type:',
          msg.type,
          'delta:',
          JSON.stringify(deltaContent?.slice(0, 50)),
          'existIdx:',
          existingIndex,
          'existContent:',
          existingIndex >= 0
            ? JSON.stringify(
                (typeof this.accumulatedMessages[existingIndex].content === 'string'
                  ? this.accumulatedMessages[existingIndex].content
                  : ''
                ).slice(0, 50),
              )
            : 'N/A',
        );
      }
      if (existingIndex >= 0) {
        const existing = this.accumulatedMessages[existingIndex];
        // content 增量拼接
        const deltaContent = typeof msg.content === 'string' ? msg.content : '';
        const existingContent = typeof existing.content === 'string' ? existing.content : '';
        const newContent = existingContent + deltaContent;

        // tool_calls 增量合并：追加新的 tool_call，更新已有的
        let mergedToolCalls = existing.tool_calls ? [...existing.tool_calls] : [];
        if (Array.isArray(msg.tool_calls) && msg.tool_calls.length > 0) {
          for (const tc of msg.tool_calls) {
            const existingTcIdx = mergedToolCalls.findIndex((t) => t.id === tc.id);
            if (existingTcIdx >= 0) {
              mergedToolCalls[existingTcIdx] = { ...mergedToolCalls[existingTcIdx], ...tc };
            } else {
              mergedToolCalls.push(tc);
            }
          }
        }
        if (DEBUG) {
          console.log(' existingIndex:', existingIndex);
          console.log(' newContent:', newContent);
        }
        this.accumulatedMessages[existingIndex] = {
          ...existing,
          ...msg,
          content: newContent,
          tool_calls: mergedToolCalls.length > 0 ? mergedToolCalls : existing.tool_calls,
          // 保留已有的 response_metadata，只在新消息有时才覆盖
          response_metadata: msg.response_metadata || existing.response_metadata,
        };
        if (DEBUG) {
          console.log(' this.accumulatedMessages:', [...this.accumulatedMessages]);
        }
      } else {
        this.accumulatedMessages.push({ ...msg });
      }
    }
  }

  /**
   * 处理 messages 事件
   * messages 事件是 token 级增量数据，对 content 做累积拼接实现逐字渲染
   * 重连后收到新的 messages 事件说明新数据开始流入，清除重连标志
   */
  private handleMessagesEvent(messages: LangGraphMessage[]): LangGraphProcessedData {
    if (!messages || !Array.isArray(messages)) {
      return this.buildResult();
    }
    // messages 事件是增量 delta，需要累积拼接 content
    this.mergeMessagesIncremental(messages);
    return this.buildResult();
  }

  /**
   * 处理 values 事件
   * 重连期间只追加新消息，不更新已有消息（保护断连前的数据）
   * 正常流：按 ID 合并更新
   */
  private handleValuesEvent(data: Record<string, unknown>): LangGraphProcessedData {
    if (!data) return this.buildResult();

    if (Array.isArray(data.messages)) {
      // 清除流式累积的合成 chunk（id 为 __streaming_ai_chunk__），
      // 避免与 values 快照的完整 AI 消息重复
      this.accumulatedMessages = this.accumulatedMessages.filter(
        (m) => m.id !== '__streaming_ai_chunk__',
      );
      this.mergeMessages(data.messages as LangGraphMessage[]);
    }

    // 处理中断
    if (data.__interrupt__) {
      this.processInterrupt(data.__interrupt__ as InterruptData);
    }

    return this.buildResult();
  }

  /**
   * 处理 updates 事件
   * updates 事件包含节点完成后的完整输出，使用全量替换（非增量拼接）
   * LangGraph updates 事件格式通常是: { "nodeName": { messages: [...] } }
   *
   * 与 values 事件一样，合并完整消息前需先清除流式累积的合成 chunk（__streaming_ai_chunk__），
   * 避免合成 chunk 与真实 AI 消息同帧共存导致 UI 短暂展示重复内容
   */
  private handleUpdatesEvent(data: Record<string, unknown>): LangGraphProcessedData | null {
    // console.log('[LangGraphSSE] Update event:', data);

    if (!data || typeof data !== 'object') {
      return null;
    }

    // updates 事件包含完整消息，使用全量替换（mergeMessages），不走增量拼接
    if (Array.isArray(data.messages)) {
      // 清除流式累积的合成 chunk，避免与完整 AI 消息重复
      this.accumulatedMessages = this.accumulatedMessages.filter(
        (m) => m.id !== '__streaming_ai_chunk__',
      );
      this.mergeMessages(data.messages as LangGraphMessage[]);
      return this.buildResult();
    }

    // 遍历各节点的更新，寻找 messages
    for (const nodeName of Object.keys(data)) {
      const nodeUpdate = data[nodeName];
      if (nodeUpdate && typeof nodeUpdate === 'object') {
        const updateData = nodeUpdate as Record<string, unknown>;
        if (Array.isArray(updateData.messages)) {
          // 清除流式累积的合成 chunk，避免与完整 AI 消息重复
          this.accumulatedMessages = this.accumulatedMessages.filter(
            (m) => m.id !== '__streaming_ai_chunk__',
          );
          this.mergeMessages(updateData.messages as LangGraphMessage[]);
          return this.buildResult();
        }
      }
    }

    // 没有找到 messages，返回当前状态
    return this.buildResult();
  }

  /**
   * 处理中断事件
   */
  private handleInterruptEvent(data: InterruptData): LangGraphProcessedData {
    this.processInterrupt(data);
    return this.buildResult();
  }
  private handleReportEvent(data: Record<string, unknown>): LangGraphProcessedData {
    if (DEBUG) {
      console.log('handleReportEvent:', data);
    }
    this.isReport = true;
    return this.buildResult();
  }

  /**
   * 处理 guess_questions 事件（问答结束后的推荐问题）
   * 帧格式: {"data":{"questions":string[]},"costTime":number,"type":"guess_questions"}
   * parseLangGraphEvent 已提取 data 层，此处收到 { questions: [...] }
   */
  private handleGuessQuestionsEvent(data: Record<string, unknown>): LangGraphProcessedData {
    if (DEBUG) {
      console.log('handleGuessQuestionsEvent:', data);
    }
    if (data && Array.isArray(data.questions)) {
      this.guessQuestions = (data.questions as unknown[]).filter(
        (q): q is string => typeof q === 'string' && q.trim() !== '',
      );
    }
    return this.buildResult();
  }

  /**
   * 处理 end 事件（问答结束，返回本次总耗时）
   * 帧格式: {"run_id":string,"elapsed_seconds":number,"costTime":number}
   * elapsed_seconds 单位为秒（可能带小数），costTime 单位为毫秒，优先取 elapsed_seconds
   */
  private handleEndEvent(data: Record<string, unknown>): LangGraphProcessedData {
    if (DEBUG) {
      console.log('handleEndEvent:', data);
    }
    const resolved = resolveElapsedSeconds(data?.elapsed_seconds, data?.costTime);
    if (resolved !== undefined) {
      this.elapsedSeconds = resolved;
    }
    return this.buildResult();
  }

  /**
   * 处理中断数据
   */
  private processInterrupt(data: InterruptData): void {
    this.currentInterrupt = data;

    // 解析 action requests
    if (data?.value) {
      const parsed = parseInterruptToActionRequests(data.value);
      this.actionRequestsMap = parsed.actionRequests;
      this.reviewConfigsMap = parsed.reviewConfigs;
    }
  }

  /**
   * 处理错误事件
   * 构造合成 AI 消息，将 error.message 通过 processedMessages 渲染到页面
   */
  private handleErrorEvent(data: unknown): LangGraphProcessedData {
    const error = data as { message?: string };
    const errorMessage = error?.message || 'Unknown error';
    console.error('[LangGraphSSE] Error event:', errorMessage);

    // 构造合成 AI 消息，借用 ai 类型以走通渲染管线
    const syntheticMsg: LangGraphMessage = {
      id: `${SYSTEM_ERROR_MESSAGE_ID_PREFIX}${Date.now()}`,
      type: 'ai',
      content: errorMessage,
      response_metadata: { finish_reason: 'stop' },
    };
    this.accumulatedMessages.push(syntheticMsg);

    const result = this.buildResult();
    result.isError = true;
    result.errorMessage = errorMessage;
    return result;
  }

  /**
   * 处理通用事件（尝试从数据中提取消息）
   * 对 error 类型事件做防御性拦截，避免与 handleErrorEvent 逻辑冲突
   */
  private handleGenericEvent(eventType: string, data: unknown): LangGraphProcessedData | null {
    // 防御：如果事件类型或数据中包含 error 特征，交由 handleErrorEvent 处理或直接跳过
    // 避免与 switch-case 中的 case 'error' 产生重复处理
    if (eventType.includes('error') || eventType.includes('Error')) {
      console.warn('[LangGraphSSE] 检测到含 error 特征的未知事件类型，交由 handleErrorEvent 处理:', eventType);
      return this.handleErrorEvent(data);
    }

    // 尝试检测是否包含消息数据
    if (data && typeof data === 'object') {
      const dataObj = data as Record<string, unknown>;

      // 防御：数据中包含 error 结构时跳过，避免误当作普通消息处理
      if (dataObj.error && typeof dataObj.error === 'object') {
        console.warn('[LangGraphSSE] 未知事件数据中包含 error 结构，交由 handleErrorEvent 处理:', eventType);
        return this.handleErrorEvent(dataObj.error);
      }

      // 检测消息数组
      if (Array.isArray(dataObj.messages)) {
        return this.handleMessagesEvent(dataObj.messages as LangGraphMessage[]);
      }

      // 检测单个消息
      if (dataObj.type && dataObj.id) {
        return this.handleMessagesEvent([dataObj as LangGraphMessage]);
      }
    }

    if (DEBUG) {
      console.log('[LangGraphSSE] Unhandled event type:', eventType);
    }
    return this.buildResult();
  }

  /**
   * 构建返回结果
   */
  private buildResult(): LangGraphProcessedData {
    const processed = processMessages(this.accumulatedMessages, this.currentInterrupt);

    // 注入 isReport 标记：找到最后一条 AI 类型的 processedMessage
    if (this.isReport) {
      for (let i = processed.length - 1; i >= 0; i--) {
        if (processed[i].message.type === 'ai' || processed[i].message.type === 'AIMessageChunk') {
          processed[i].isReport = true;
          break;
        }
      }
    }

    return {
      processedMessages: processed,
      rawMessages: [...this.accumulatedMessages],
      interrupt: this.currentInterrupt,
      actionRequestsMap: this.actionRequestsMap,
      reviewConfigsMap: this.reviewConfigsMap,
      guessQuestions: [...this.guessQuestions],
      elapsedSeconds: this.elapsedSeconds,
    };
  }
}

// 全局状态实例
let globalState: LangGraphState | null = null;

/**
 * 获取全局 LangGraph 状态实例
 */
export function getLangGraphState(): LangGraphState {
  if (!globalState) {
    globalState = new LangGraphState();
  }
  return globalState;
}

/**
 * 重置全局状态
 */
export function resetLangGraphState(): void {
  if (globalState) {
    globalState.reset();
  } else {
    globalState = new LangGraphState();
  }
}

/**
 * 解析 SSE 原始事件数据
 * @param event SSE 事件对象 { event?: string, data: string }
 * @returns 解析后的事件类型和数据，解析失败返回 null
 */
export function parseLangGraphEvent(event: { event?: string; data: string }): {
  eventType: string;
  data: unknown;
} | null {
  try {
    // 跳过空数据
    if (!event.data || event.data.trim() === '') {
      return null;
    }

    // 跳过 [DONE] 标记
    if (event.data === '[DONE]') {
      return null;
    }

    // 解析事件类型
    const eventType = event.event || 'message';

    // 解析数据
    const parsedData = JSON.parse(event.data);

    // LangGraph 事件格式可能是 { event, data } 嵌套
    const actualEventType = parsedData.event || parsedData.type || eventType;
    const actualData = parsedData.data || parsedData;

    if (DEBUG) {
      console.log('[LangGraphSSE] Parsed event:', { actualEventType, actualData });
    }

    return {
      eventType: actualEventType,
      data: actualData,
    };
  } catch (err) {
    if (DEBUG) {
      console.error('[LangGraphSSE] Parse error:', err, 'raw data:', event.data);
    }
    return null;
  }
}

/**
 * 处理 LangGraph SSE 消息（便捷函数）
 * 在 index.vue 的 onMessage 中调用
 * @param event SSE 事件对象 { event?: string, data: string }
 * @param state LangGraph 状态实例（可选，默认使用全局实例）
 * @returns 处理后的数据，如果无需更新则返回 null
 */
export function handleLangGraphMessage(
  event: { event?: string; data: string },
  state?: LangGraphState,
): LangGraphProcessedData | null {
  const parsed = parseLangGraphEvent(event);
  if (DEBUG) {
    console.log('[LangGraphSSE] handleLangGraphMessage parsed:', parsed);
  }
  if (!parsed) return null;

  const stateInstance = state || getLangGraphState();
  return stateInstance.handleEvent(parsed.eventType, parsed.data);
}

/**
 * 将 LangGraphProcessedData 转换为可序列化的格式
 * 用于存储到 chatStore（Map 转 Record）
 */
export function serializeLangGraphData(data: LangGraphProcessedData): {
  processedMessages: ProcessedMessage[];
  interrupt?: InterruptData;
  actionRequestsMap?: Record<string, ActionRequest>;
  reviewConfigsMap?: Record<string, ReviewConfig>;
  isError?: boolean;
  errorMessage?: string;
  guessQuestions?: string[];
  elapsedSeconds?: number;
} {
  // 1. 找到最后一个 type = human 的 index（兼容不支持 findLastIndex 的浏览器）
  let lastHumanIndex = -1;
  for (let i = data.processedMessages.length - 1; i >= 0; i--) {
    if (data.processedMessages[i].message.type === 'human') {
      lastHumanIndex = i;
      break;
    }
  }
  // 2. 从该 index 开始截取到末尾；若无 human 消息（追问场景），返回全部消息
  const newProcessedMessages =
    lastHumanIndex !== -1 ? data.processedMessages.slice(lastHumanIndex) : data.processedMessages;
  return {
    processedMessages: newProcessedMessages,
    interrupt: data.interrupt,
    actionRequestsMap: data.actionRequestsMap ? Object.fromEntries(data.actionRequestsMap) : undefined,
    reviewConfigsMap: data.reviewConfigsMap ? Object.fromEntries(data.reviewConfigsMap) : undefined,
    isError: data.isError,
    errorMessage: data.errorMessage,
    guessQuestions: data.guessQuestions,
    elapsedSeconds: data.elapsedSeconds,
  };
}
