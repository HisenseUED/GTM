/*
 * @Description: 前端报错兜底场景（对齐智能投放助手 7.2.9 + GTM PRD 异常状态文案）：
 *   报错以输入框上方 Alert 条呈现，对话中只保留用户消息，不生成 AI 回复
 */

/** 用户操作：重试 / 联系管理员 / 重新登录 */
export type GtmErrorAction = 'retry' | 'contact-admin' | 'relogin';

/** 报错场景 */
export interface IGtmErrorScenario {
  id: string; // 场景 ID
  message: string; // 提示文案
  action: GtmErrorAction; // 主按钮操作
  code: string; // 演示用错误码
  triggers: string[]; // 演示触发词（问题中包含即命中）
}

/** 主按钮文案 */
export const GTM_ERROR_ACTION_TEXT: Record<GtmErrorAction, string> = {
  retry: '重试',
  'contact-admin': '联系管理员',
  relogin: '重新登录',
};

/** 报错场景表 */
export const GTM_ERROR_SCENARIOS: IGtmErrorScenario[] = [
  { id: 'network', message: '当前网络不可用，请检查网络连接后重试', action: 'retry', code: '1001', triggers: ['网络异常', '模拟断网', '断网'] },
  { id: 'timeout', message: '请求超时，请重新尝试', action: 'retry', code: '1002', triggers: ['模拟超时'] },
  { id: 'agent', message: '智能体运行错误，请重新尝试', action: 'retry', code: '3002', triggers: ['模拟执行报错'] },
  { id: 'unavailable', message: '服务暂时不可用，请稍后重试', action: 'retry', code: '5003', triggers: ['模拟服务维护'] },
  {
    id: 'datasource',
    message: '数据获取异常，请稍后重试；若持续异常请信鸿联系管理员(xxxx)排查数据源；',
    action: 'retry',
    code: '6001',
    triggers: ['模拟数据源故障', '数据异常', '接口异常'],
  },
  { id: 'query', message: '数据查询失败，请重新尝试', action: 'retry', code: '6002', triggers: ['模拟查询失败'] },
  {
    id: 'forbidden',
    message: '暂无权限，请联系管理员增加该品类的权限',
    action: 'contact-admin',
    code: '4003',
    triggers: ['无品类权限', '模拟无权限', '冰箱', '空调', '洗衣机'],
  },
  { id: 'auth', message: '登录状态已失效，请重新登录', action: 'relogin', code: '4001', triggers: ['模拟登录失效'] },
];

/**
 * 生成 32 位十六进制 Trace ID
 * @returns {string} Trace ID
 */
export function genTraceId(): string {
  let id = '';
  for (let i = 0; i < 32; i += 1) {
    id += Math.floor(Math.random() * 16).toString(16);
  }
  return id;
}

/**
 * 按问题识别要模拟的报错场景
 * @param {string} text 问题
 * @returns {IGtmErrorScenario | undefined} 命中的场景
 */
export function detectErrorScenario(text: string): IGtmErrorScenario | undefined {
  return GTM_ERROR_SCENARIOS.find((item) => item.triggers.some((word) => text.includes(word)));
}
