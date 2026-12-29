/**
 * LangGraph 类型定义
 */

// 工具调用状态
export type ToolCallStatus = 'pending' | 'completed' | 'interrupted' | 'error';

// 工具调用
export interface ToolCall {
  id: string;
  name: string;
  display_name?: string;
  args: Record<string, unknown>;
  status?: ToolCallStatus;
  result?: string;
  textBefore?: string;
}

// LangGraph 消息内容类型
export type MessageContent = string | Array<{ type: string; text?: string; [key: string]: unknown }>;

// LangGraph 原始消息
export interface LangGraphMessage {
  id: string;
  type: 'human' | 'ai' | 'tool' | 'system' | 'AIMessageChunk';
  content: MessageContent;
  tool_calls?: Array<{
    id: string;
    name: string;
    display_name?: string;
    args: Record<string, unknown>;
  }>;
  tool_call_id?: string;
  name?: string;
  /** tool 消息完成时携带的展示名称（完成态文案） */
  display_name?: string;
  [key: string]: unknown;
}

// 处理后的消息
export interface ProcessedMessage {
  message: LangGraphMessage;
  toolCalls: ToolCall[];
  showAvatar: boolean;
  isReport?: boolean;
}

// 中断数据
export interface InterruptData {
  value: unknown;
  resumable?: boolean;
  ns?: string[];
  when?: string;
}

// 操作请求
export interface ActionRequest {
  name: string;
  args?: Record<string, unknown>;
  description?: string;
  [key: string]: unknown;
}

// 审核配置
export interface ReviewConfig {
  actionName: string;
  reviewType?: string;
  description?: string;
  [key: string]: unknown;
}
