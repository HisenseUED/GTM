import type { SystemAlertLevel, SystemErrorType } from '@chatbi/shared/constants/enum';

/**
 * 系统提醒数据
 *
 * 描述一次系统级异常（网络中断、无法获取 hidata 数据等）在用户侧需要呈现的内容。
 * 由 shared/utils/systemAlert 中的构造函数产出，挂载到 Chat.Chat.systemAlert，
 * 最终由端上的 SystemAlert 组件渲染。
 */
export interface SystemAlert {
  /** 提醒级别，决定配色与语义 */
  level: SystemAlertLevel;
  /** 错误类型，便于后续埋点与差异化处理 */
  type: SystemErrorType;
  /** 标题，如「网络超时」 */
  title: string;
  /** 描述，已包含后端返回的具体原因 */
  description: string;
  /** 操作按钮文案；为空表示无操作按钮样式 */
  actionText?: string;
}
