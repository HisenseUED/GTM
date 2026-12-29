/*
 * @Description: GTM 职位角色选取：多角色时管理员、总经理优先，其余（经理、专员等）取列表最靠前的
 */
import { GTM_PRIORITY_ROLE_KEYWORDS } from '../constants/gtm';

/**
 * 从角色列表选出用于展示的职位
 * @param {string[] | undefined} roles 角色列表（接口返回顺序）
 * @returns {string} 职位，无角色时返回空字符串
 */
export function pickDisplayRole(roles: string[] | undefined): string {
  const list = (roles || []).filter(Boolean);
  // 按优先级关键字依次匹配（管理员 > 总经理），命中即返回
  for (const keyword of GTM_PRIORITY_ROLE_KEYWORDS) {
    const hit = list.find((role) => role.toLowerCase().includes(keyword));
    if (hit) {
      return hit;
    }
  }
  // 无优先角色：取最靠前的
  return list[0] || '';
}
