/*
 * @Description: 历史对话操作（置顶 / 重命名 / 删除）失败提示文案，Web 与 Mobile 共用
 */
import { getHttpStatus } from '../../api/gtm/request';
import { SESSION_PIN_LIMIT } from '../../constants/gtm';

// 操作类型：pin 置顶 / unpin 取消置顶 / rename 重命名 / delete 删除
export type SessionAction = 'pin' | 'unpin' | 'rename' | 'delete';

// 各操作的兜底提示
const FALLBACK_MESSAGES: Record<SessionAction, string> = {
  pin: '置顶失败，请稍后重试',
  unpin: '取消置顶失败，请稍后重试',
  rename: '重命名失败，请稍后重试',
  delete: '删除失败，请稍后重试',
};

/**
 * 获取操作失败提示：409 按操作区分（置顶达上限 / 删除时会话正在停止），其余优先使用后端返回信息
 * @param {unknown} error 异常
 * @param {SessionAction} action 操作类型
 * @returns {string} 提示文案
 */
export function getSessionActionError(error: unknown, action: SessionAction): string {
  if (getHttpStatus(error) === 409) {
    if (action === 'pin') {
      return `置顶对话已达上限（${SESSION_PIN_LIMIT}个）`;
    }
    if (action === 'delete') {
      return '对话正在停止，请稍后重试';
    }
  }
  return error instanceof Error && error.message ? error.message : FALLBACK_MESSAGES[action];
}
