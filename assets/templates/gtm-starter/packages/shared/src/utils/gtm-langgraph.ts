/*
 * @Description: LangGraph 回答渲染纯函数（Web / Mobile 共用，无 UI 依赖）
 *   合并规则与 Web AnswerLangGraph 一致：工具调用按 id 去重合并、正文保留最长片段；
 *   子智能体识别与 LangGraphChatMessage 一致：name === 'task' 且 args.subagent_type 非空
 */
import type { ProcessedMessage, ToolCall } from '../types/langgraph';

/** 子智能体（移动端渲染用） */
export interface IGtmSubAgent {
  id: string;
  name: string;
  input: string;
  output: string;
  status: 'pending' | 'active' | 'completed' | 'error';
}

/** 合并后的回答 */
export interface IGtmAnswerView {
  content: string;
  toolCalls: ToolCall[];
  subAgents: IGtmSubAgent[];
}

/**
 * 是否为 AI 消息
 * @param {ProcessedMessage} item 消息
 * @returns {boolean} 是否 AI
 */
function isAiMessage(item: ProcessedMessage): boolean {
  return item.message.type === 'ai' || item.message.type === 'AIMessageChunk';
}

/**
 * 提取消息文本（兼容数组形式 content）
 * @param {unknown} content 消息 content
 * @returns {string} 文本
 */
export function extractLangGraphText(content: unknown): string {
  if (typeof content === 'string') {
    return content;
  }
  if (Array.isArray(content)) {
    return content
      .map((item: unknown) => {
        if (typeof item === 'string') {
          return item;
        }
        if (item && typeof item === 'object' && 'text' in item) {
          return String((item as { text?: string }).text || '');
        }
        return '';
      })
      .join('');
  }
  return '';
}

/**
 * 工具调用结果转文本
 * @param {unknown} value 结果
 * @returns {string} 文本
 */
function stringifyResult(value: unknown): string {
  if (value === undefined || value === null) {
    return '';
  }
  return typeof value === 'string' ? value : JSON.stringify(value);
}

/**
 * 子智能体状态归一
 * @param {string | undefined} status 工具调用状态
 * @returns {IGtmSubAgent['status']} 状态
 */
function normalizeStatus(status: string | undefined): IGtmSubAgent['status'] {
  if (status === 'completed' || status === 'error' || status === 'pending') {
    return status;
  }
  return 'active';
}

/**
 * 构建回答视图：合并多条 AI 消息，拆分子智能体与常规工具调用
 * @param {ProcessedMessage[] | undefined} list 处理后的消息
 * @returns {IGtmAnswerView} 回答视图
 */
export function buildAnswerView(list: ProcessedMessage[] | undefined): IGtmAnswerView {
  const aiMessages = (list || []).filter(isAiMessage);
  const seen = new Set<string>();
  const toolCalls: ToolCall[] = [];
  let content = '';
  aiMessages.forEach((item) => {
    (item.toolCalls || []).forEach((call) => {
      if (!seen.has(call.id)) {
        seen.add(call.id);
        toolCalls.push(call);
      }
    });
    const text = extractLangGraphText(item.message.content);
    // 保留最长正文（避免流式累积与 values 快照短暂重复）
    if (text.trim().length > content.trim().length) {
      content = text;
    }
  });
  const isSubAgent = (call: ToolCall) => call.name === 'task' && !!call.args?.subagent_type;
  return {
    content,
    // 后端可能下发 canceled（未纳入 ToolCallStatus 类型），按字符串比较过滤
    toolCalls: toolCalls.filter((call) => !isSubAgent(call) && String(call.status) !== 'canceled'),
    subAgents: toolCalls.filter(isSubAgent).map((call) => ({
      id: call.id,
      name: String(call.args.subagent_type),
      input: String(call.args.description || ''),
      output: stringifyResult(call.result),
      status: normalizeStatus(call.status),
    })),
  };
}
