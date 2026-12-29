/*
 * @Description: GTM 对话接口：会话分页/详情/新建、LangGraph 流式问答、反馈
 *   流式协议与 ChatBI LangGraph 模式一致（values / messages / updates / interrupt / guess_questions / end），
 *   接口层只透传原始帧，由 LangGraphState 统一解析
 */
import { fetchEventSource } from '@microsoft/fetch-event-source';
import type {
  IChatAskParams,
  IChatSession,
  IChatSessionDetail,
  IChatStreamHandlers,
  IFeedbackForm,
  IPageResult,
} from '../../types/gtm';
import { SESSION_PIN_LIMIT, SESSION_TITLE_MAX } from '../../constants/gtm';
import { buildMscHeaders, redirectToMscLogin } from '../../utils/gtm-auth';
import { mockLangGraphStream, sessionTable } from './mock-chat';
import { USE_GTM_CHAT_MOCK, gtmRequest, mockSuccess, unwrap } from './request';

// mock：已置顶会话 ID
const mockPinnedIds: string[] = [];

/**
 * 获取会话分页（置顶优先，其余按更新时间倒序）
 * @param {number} pageNum 页码
 * @param {number} pageSize 每页条数
 * @returns {Promise<IPageResult<IChatSession>>} 分页
 */
export function getSessionPageApi(pageNum: number, pageSize: number): Promise<IPageResult<IChatSession>> {
  if (USE_GTM_CHAT_MOCK) {
    // 置顶优先，其余按更新时间倒序
    const sorted = [...sessionTable].sort(
      (a, b) =>
        Number(mockPinnedIds.includes(b.id)) - Number(mockPinnedIds.includes(a.id)) || b.updatedAt - a.updatedAt,
    );
    const start = (pageNum - 1) * pageSize;
    const list = sorted
      .slice(start, start + pageSize)
      .map(({ id, title, updatedAt, dataDeadline }) => ({ id, title, updatedAt, dataDeadline }));
    return unwrap(mockSuccess({ list, total: sorted.length, pageNum, pageSize }, 300));
  }
  return unwrap(
    gtmRequest<IPageResult<IChatSession>>({ url: '/gtm/gtm-backed/gtm/chat/sessions', method: 'get', params: { pageNum, pageSize } }),
  );
}

/**
 * 获取会话详情
 * @param {string} id 会话 ID
 * @returns {Promise<IChatSessionDetail>} 会话详情
 */
export async function getSessionDetailApi(id: string): Promise<IChatSessionDetail> {
  if (USE_GTM_CHAT_MOCK) {
    const detail = sessionTable.find((item) => item.id === id);
    if (!detail) {
      throw new Error('加载失败，请重试');
    }
    return unwrap(mockSuccess(JSON.parse(JSON.stringify(detail)) as IChatSessionDetail, 300));
  }
  return unwrap(gtmRequest<IChatSessionDetail>({ url: '/gtm/gtm-backed/gtm/chat/session', method: 'get', params: { id } }));
}

/**
 * 新建会话（以首条问题生成标题，超长截断）
 * @param {string} question 首条问题
 * @returns {Promise<IChatSession>} 新会话
 */
export function createSessionApi(question: string): Promise<IChatSession> {
  const title = question.trim() ? question.trim().slice(0, SESSION_TITLE_MAX) : '新建会话';
  if (USE_GTM_CHAT_MOCK) {
    const now = Date.now();
    const session: IChatSessionDetail = { id: `S-${now}`, title, updatedAt: now, dataDeadline: now, messages: [] };
    sessionTable.unshift(session);
    return unwrap(mockSuccess({ id: session.id, title, updatedAt: now, dataDeadline: now }, 100));
  }
  return unwrap(gtmRequest<IChatSession>({ url: '/gtm/gtm-backed/gtm/chat/session', method: 'post', data: { title } }));
}

/**
 * 获取置顶会话 ID 列表
 * @returns {Promise<string[]>} 置顶会话 ID
 */
export function getPinnedSessionIdsApi(): Promise<string[]> {
  if (USE_GTM_CHAT_MOCK) {
    return unwrap(mockSuccess([...mockPinnedIds], 100));
  }
  return unwrap(gtmRequest<string[]>({ url: '/gtm/gtm-backed/gtm/chat/session/pins', method: 'get' }));
}
/**
 * 置顶 / 取消置顶会话（上限 SESSION_PIN_LIMIT 个，超出后端返回 409）
 * @param {string} sessionId 会话 ID
 * @param {boolean} pinned true 置顶，false 取消置顶
 * @returns {Promise<null>} 结果
 */
export function pinSessionApi(sessionId: string, pinned: boolean): Promise<null> {
  if (USE_GTM_CHAT_MOCK) {
    const index = mockPinnedIds.indexOf(sessionId);
    if (pinned && index < 0) {
      if (mockPinnedIds.length >= SESSION_PIN_LIMIT) {
        throw new Error(`置顶对话已达上限（${SESSION_PIN_LIMIT}个）`);
      }
      mockPinnedIds.push(sessionId);
    }
    if (!pinned && index >= 0) {
      mockPinnedIds.splice(index, 1);
    }
    return unwrap(mockSuccess(null, 100));
  }
  return unwrap(
    gtmRequest<null>({ url: '/gtm/gtm-backed/gtm/chat/session/pin', method: 'post', data: { sessionId, pinned } }),
  );
}
/**
 * 重命名会话（标题 ≤ SESSION_TITLE_MAX 字符，不改变更新时间）
 * @param {string} sessionId 会话 ID
 * @param {string} title 新标题
 * @returns {Promise<IChatSession>} 更新后的会话
 */
export function renameSessionApi(sessionId: string, title: string): Promise<IChatSession> {
  if (USE_GTM_CHAT_MOCK) {
    const target = sessionTable.find((item) => item.id === sessionId);
    if (!target) {
      throw new Error('会话不存在');
    }
    target.title = title;
    const { id, updatedAt, dataDeadline } = target;
    return unwrap(mockSuccess({ id, title, updatedAt, dataDeadline }, 100));
  }
  return unwrap(
    gtmRequest<IChatSession>({ url: '/gtm/gtm-backed/gtm/chat/session/rename', method: 'post', data: { sessionId, title } }),
  );
}
/**
 * 删除会话（物理删除，不可恢复；会话不存在按成功处理）
 * @param {string} sessionId 会话 ID
 * @returns {Promise<null>} 结果
 */
export function deleteSessionApi(sessionId: string): Promise<null> {
  if (USE_GTM_CHAT_MOCK) {
    const index = sessionTable.findIndex((item) => item.id === sessionId);
    if (index >= 0) {
      sessionTable.splice(index, 1);
    }
    const pinIndex = mockPinnedIds.indexOf(sessionId);
    if (pinIndex >= 0) {
      mockPinnedIds.splice(pinIndex, 1);
    }
    return unwrap(mockSuccess(null, 100));
  }
  return unwrap(gtmRequest<null>({ url: '/gtm/gtm-backed/gtm/chat/session/delete', method: 'post', data: { sessionId } }));
}
/**
 * LangGraph 流式提问（mock / SSE 双实现，回调原样透传 LangGraph 帧）
 * @param {IChatAskParams} params 提问参数
 * @param {IChatStreamHandlers} handlers 回调
 * @param {AbortSignal} signal 中断信号
 * @returns {Promise<void>} 完成
 */
export function askStreamApi(
  params: IChatAskParams,
  handlers: IChatStreamHandlers,
  signal: AbortSignal,
): Promise<void> {
  if (USE_GTM_CHAT_MOCK) {
    return mockLangGraphStream(params, handlers, signal);
  }
  return fetchEventSource('/gtm/gtm-backed/gtm/chat/stream', {
    method: 'POST',
    // 复用 msc-front 登录态请求头（Bearer token 等）
    headers: { 'Content-Type': 'application/json', ...buildMscHeaders() },
    body: JSON.stringify(params),
    signal,
    openWhenHidden: true,
    async onopen(response) {
      // 登录失效：回 msc-front 登录，并终止流
      if (response.status === 401) {
        redirectToMscLogin();
        throw new Error('unauthorized');
      }
      if (!response.ok) {
        throw new Error(`stream_open_failed_${response.status}`);
      }
    },
    onmessage(event) {
      handlers.onFrame({ event: event.event, data: event.data });
    },
    onclose() {
      handlers.onClose();
    },
    onerror(error: unknown) {
      handlers.onError(error);
      // 抛出错误以终止 fetch-event-source 自动重连，由上层统一处理重试
      throw error;
    },
  });
}

/**
 * 提交回答反馈（有用 / 无用 / 取消 / 反馈原因）
 * @param {IFeedbackForm} form 反馈
 * @returns {Promise<null>} 结果
 */
export function submitFeedbackApi(form: IFeedbackForm): Promise<null> {
  if (USE_GTM_CHAT_MOCK) {
    return unwrap(mockSuccess(null));
  }
  return unwrap(gtmRequest<null>({ url: '/gtm/gtm-backed/gtm/chat/feedback', method: 'post', data: form }));
}
