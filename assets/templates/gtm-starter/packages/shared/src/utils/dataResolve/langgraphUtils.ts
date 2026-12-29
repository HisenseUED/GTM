/**
 * Chat 工具函数
 * 从 skillflow_frontend-main 迁移
 */

import type {
  LangGraphMessage,
  ToolCall,
  ProcessedMessage,
  InterruptData,
  ActionRequest,
  ReviewConfig,
} from '@chatbi/shared/types/langgraph';

/**
 * 从 LangGraphMessage 中提取字符串内容
 * 处理简单字符串和复杂数组结构
 */
export function extractStringFromMessageContent(message: LangGraphMessage): string {
  // 简单字符串内容
  if (typeof message.content === 'string') {
    return message.content;
  }

  // 数组内容（复杂消息结构）
  if (Array.isArray(message.content)) {
    return message.content
      .filter((c: unknown) => {
        // 包含 text 类型对象
        if (typeof c === 'object' && c !== null && 'type' in c && (c as { type: string }).type === 'text') {
          return true;
        }
        // 包含纯字符串
        if (typeof c === 'string') {
          return true;
        }
        return false;
      })
      .map((c: unknown) => {
        if (typeof c === 'string') {
          return c;
        }
        if (typeof c === 'object' && c !== null && 'text' in c) {
          return (c as { text?: string }).text || '';
        }
        return '';
      })
      .join('');
  }

  // 其他类型返回空
  return '';
}

/**
 * 从 SubAgent 数据结构中提取内容
 */
export function extractSubAgentContent(data: unknown): string {
  // 简单字符串
  if (typeof data === 'string') {
    return data;
  }

  // 对象结构
  if (data && typeof data === 'object') {
    const dataObj = data as Record<string, unknown>;

    // 优先提取 description
    if (dataObj.description && typeof dataObj.description === 'string') {
      return dataObj.description;
    }

    // 然后提取 prompt
    if (dataObj.prompt && typeof dataObj.prompt === 'string') {
      return dataObj.prompt;
    }

    // 对于输出对象，尝试 result
    if (dataObj.result && typeof dataObj.result === 'string') {
      return dataObj.result;
    }

    // 回退到 JSON
    return JSON.stringify(data, null, 2);
  }

  return JSON.stringify(data, null, 2);
}

/**
 * 处理消息数组，生成 ProcessedMessage 对象
 * 处理工具调用提取和结果匹配
 * 将连续的 AI 消息分组
 */

/** 判断消息类型是否为 AI 类型（兼容流式 AIMessageChunk） */
function isAiType(type: string): boolean {
  return type === 'ai' || type === 'AIMessageChunk';
}

export function processMessages(messages: LangGraphMessage[], interrupt?: InterruptData): ProcessedMessage[] {
  // 跟踪被中断的工具调用
  const interruptedToolCallIds = new Set<string>();
  const interruptedToolNames = new Set<string>();
  // console.log(' processMessages函数 messages:', [...messages]);
  // console.log(' processMessages函数 interrupt:', interrupt);
  // 如果有中断，识别哪些工具调用被中断
  if (interrupt?.value) {
    const interruptValue = interrupt.value as Record<string, unknown>;
    if (interruptValue.tool_call_id) {
      interruptedToolCallIds.add(interruptValue.tool_call_id as string);
    }

    // 检查 action_requests 数组
    if (Array.isArray(interruptValue.action_requests)) {
      for (const req of interruptValue.action_requests) {
        const actionReq = req as { name?: string };
        if (actionReq.name) {
          interruptedToolNames.add(actionReq.name);
        }
      }
    }

    // 检查单个 action 对象
    if (interruptValue.action && typeof interruptValue.action === 'object') {
      const action = interruptValue.action as { name?: string };
      if (action.name) {
        interruptedToolNames.add(action.name);
      }
    }
  }

  const result: ProcessedMessage[] = [];

  // 跟踪待处理的 AI 文本
  let pendingAIText = '';
  // 跟踪已见的 AI 消息 ID
  const seenAIMessageIds = new Set<string>();
  // 跟踪已见的 AI 文本内容
  const seenAITextContent = new Set<string>();

  for (let index = 0; index < messages.length; index++) {
    const message = messages[index];

    // 跳过格式错误的消息
    if (!message || !message.type || !message.id) {
      continue;
    }

    if (message.type === 'human') {
      // 处理待处理的 AI 文本
      if (pendingAIText && result.length > 0) {
        const lastResult = result[result.length - 1];
        if (isAiType(lastResult.message.type)) {
          const existingContent = extractStringFromMessageContent(lastResult.message);
          if (lastResult.toolCalls.length > 0) {
            lastResult.message = {
              ...lastResult.message,
              content: existingContent ? existingContent + '\n\n' + pendingAIText : pendingAIText,
            };
          } else if (!existingContent || existingContent.trim() === '') {
            lastResult.message = {
              ...lastResult.message,
              content: pendingAIText,
            };
          }
        }
      }
      pendingAIText = '';
      // 新对话轮次开始，重置文本去重集合，允许不同轮次出现相同回答
      seenAITextContent.clear();

      // 人类消息没有工具调用
      result.push({
        message,
        toolCalls: [],
        showAvatar: index === 0 || messages[index - 1]?.type !== 'human',
      });
    } else if (message.type === 'ai' || message.type === 'AIMessageChunk') {
      // 去重 AI 消息
      if (seenAIMessageIds.has(message.id)) {
        continue;
      }
      seenAIMessageIds.add(message.id);

      // 提取文本内容
      const aiTextContent = extractStringFromMessageContent(message);
      const trimmedText = aiTextContent ? aiTextContent.trim() : '';

      // 提取工具调用
      const rawToolCalls = Array.isArray(message.tool_calls) ? message.tool_calls : [];

      // 去重 AI 文本内容
      if (trimmedText !== '' && !seenAITextContent.has(trimmedText)) {
        seenAITextContent.add(trimmedText);
        pendingAIText += (pendingAIText ? '\n\n' : '') + trimmedText;
      }

      const toolCalls: ToolCall[] = rawToolCalls
        // .filter((tc) => tc && typeof tc.id === 'string' && typeof tc.name === 'string' && tc.name_bussiness)
        .filter((tc) => tc && typeof tc.id === 'string' && typeof tc.name === 'string')
        .map((tc, tcIdx) => ({
          id: tc.id,
          name: tc.name,
          display_name: tc.display_name,
          args: tc.args || {},
          status:
            interruptedToolCallIds.has(tc.id) || interruptedToolNames.has(tc.name)
              ? ('interrupted' as const)
              : ('pending' as const),
          // 将累积的 AI 文本附加到第一个工具调用
          ...(tcIdx === 0 && pendingAIText ? { textBefore: pendingAIText } : {}),
        }));

      // 如果此 AI 消息有工具调用，pending 文本已被附加
      if (toolCalls.length > 0) {
        pendingAIText = '';
      }

      // 检查是否可以合并到前一个 AI 消息
      const prevResult = result[result.length - 1];

      if (prevResult && isAiType(prevResult.message.type)) {
        // 合并工具调用
        const existingIds = new Set(prevResult.toolCalls.map((tc) => tc.id));
        const newUnique = toolCalls.filter((tc) => !existingIds.has(tc.id));
        prevResult.toolCalls = [...prevResult.toolCalls, ...newUnique];

        if (toolCalls.length === 0 && trimmedText !== '') {
          // 纯文本 AI 消息
          if (prevResult.toolCalls.length === 0) {
            const existingContent = extractStringFromMessageContent(prevResult.message);
            prevResult.message = {
              ...prevResult.message,
              content: existingContent ? existingContent + '\n\n' + trimmedText : trimmedText,
            };
          } else {
            prevResult.message = {
              ...prevResult.message,
              content: '',
            };
          }
        } else if (toolCalls.length > 0) {
          prevResult.message = {
            ...prevResult.message,
            content: '',
          };
        }
      } else {
        // 创建新的 ProcessedMessage
        const messageForEntry =
          toolCalls.length > 0
            ? {
                ...message,
                content: '' as string | Array<{ type: string; text?: string; [key: string]: unknown }>,
              }
            : message;
        result.push({
          message: messageForEntry,
          toolCalls,
          showAvatar: true,
        });
      }
    } else if (message.type === 'tool') {
      // 工具消息包含结果 - 查找并更新对应的工具调用
      for (let i = result.length - 1; i >= 0; i--) {
        const tcIndex = result[i].toolCalls.findIndex((tc) => tc.id === message.tool_call_id);
        if (tcIndex >= 0) {
          result[i].toolCalls[tcIndex] = {
            ...result[i].toolCalls[tcIndex],
            status: 'completed',
            result: typeof message.content === 'string' ? message.content : JSON.stringify(message.content),
            // 同步更新 display_name 为完成态文案（tool 消息携带）
            ...(message.display_name ? { display_name: message.display_name } : {}),
          };
          break;
        }
      }
    }
  }

  // 处理尾部待处理文本
  if (pendingAIText && result.length > 0) {
    const lastResult = result[result.length - 1];
    if (isAiType(lastResult.message.type)) {
      const existingContent = extractStringFromMessageContent(lastResult.message);
      if (lastResult.toolCalls.length > 0) {
        lastResult.message = {
          ...lastResult.message,
          content: existingContent ? existingContent + '\n\n' + pendingAIText : pendingAIText,
        };
      } else if (!existingContent || existingContent.trim() === '') {
        lastResult.message = {
          ...lastResult.message,
          content: pendingAIText,
        };
      }
    }
  }
  return result;
}

/**
 * 解析中断值为 ActionRequests 和 ReviewConfigs
 */
export function parseInterruptToActionRequests(interruptValue: unknown): {
  actionRequests: Map<string, ActionRequest>;
  actionRequestsList: ActionRequest[];
  reviewConfigs: Map<string, ReviewConfig>;
} {
  const actionRequests = new Map<string, ActionRequest>();
  const actionRequestsList: ActionRequest[] = [];
  const reviewConfigs = new Map<string, ReviewConfig>();

  if (!interruptValue || typeof interruptValue !== 'object') {
    return { actionRequests, actionRequestsList, reviewConfigs };
  }

  const val = interruptValue as Record<string, unknown>;

  // 格式 1: action_requests 数组
  if (Array.isArray(val.action_requests)) {
    for (const req of val.action_requests) {
      const actionReq = req as ActionRequest;
      if (actionReq.name) {
        actionRequests.set(actionReq.name, actionReq);
        actionRequestsList.push(actionReq);
      }
    }
  }

  // 格式 2: 单个 action 对象
  if (actionRequestsList.length === 0 && val.action && typeof val.action === 'object') {
    const action = val.action as ActionRequest;
    if (action.name) {
      actionRequests.set(action.name, action);
      actionRequestsList.push(action);
    }
  }

  // 格式 3: tool_name/args
  if (actionRequestsList.length === 0 && typeof val.tool_name === 'string' && val.tool_name) {
    const req: ActionRequest = {
      name: val.tool_name,
      args: (val.args as Record<string, unknown>) || {},
      description: val.description as string | undefined,
    };
    actionRequests.set(val.tool_name, req);
    actionRequestsList.push(req);
  }

  // 格式 4: name/args
  if (actionRequestsList.length === 0 && typeof val.name === 'string' && val.name) {
    const req: ActionRequest = {
      name: val.name,
      args: (val.args as Record<string, unknown>) || {},
      description: val.description as string | undefined,
    };
    actionRequests.set(val.name, req);
    actionRequestsList.push(req);
  }

  // 处理 review_configs
  if (Array.isArray(val.review_configs)) {
    for (const config of val.review_configs) {
      const reviewConfig = config as ReviewConfig;
      if (reviewConfig.actionName) {
        reviewConfigs.set(reviewConfig.actionName, reviewConfig);
      }
    }
  }

  return { actionRequests, actionRequestsList, reviewConfigs };
}

/**
 * 从工具调用中识别 SubAgent
 */
export function identifySubAgentToolCalls(toolCalls: ToolCall[]): ToolCall[] {
  return toolCalls.filter((tc) => {
    if (tc.name !== 'task') {
      return false;
    }
    const subagentType = tc.args?.subagent_type;
    return subagentType !== undefined && subagentType !== null && subagentType !== '';
  });
}
