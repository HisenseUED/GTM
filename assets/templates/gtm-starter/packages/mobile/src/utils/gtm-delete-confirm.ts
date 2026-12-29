/*
 * @Description: 移动端删除确认弹窗（Figma 511:60137）：标题固定「删除确认」，按钮固定「取消」「确定」，
 *   外观由全局样式 .gtm-delete-confirm 提供；正文由业务传入
 */
import { showConfirmDialog } from 'vant';

/** 删除确认参数 */
export interface IDeleteConfirmOptions {
  /** 正文（文案由产品确定） */
  message: string;
  /** 点击「确定」后的处理：返回 false 保留弹窗 */
  beforeConfirm?: () => Promise<boolean>;
}

/**
 * 打开删除确认弹窗
 * @param {IDeleteConfirmOptions} options 参数
 * @returns {Promise<unknown>} 确定时 resolve，取消时 reject
 */
export function showDeleteConfirm(options: IDeleteConfirmOptions): Promise<unknown> {
  return showConfirmDialog({
    title: '删除确认',
    message: options.message,
    className: 'gtm-delete-confirm',
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    messageAlign: 'left',
    beforeClose: async (action) => {
      if (action !== 'confirm' || !options.beforeConfirm) {
        return true;
      }
      return options.beforeConfirm();
    },
  });
}
