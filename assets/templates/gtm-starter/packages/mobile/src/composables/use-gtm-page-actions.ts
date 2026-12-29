/*
 * @Description: 顶栏右侧操作注册：功能页在激活时注册刷新 / 导出处理函数，布局顶栏据此展示并触发
 */
import { onActivated, onBeforeUnmount, onDeactivated, shallowRef } from 'vue';

/** 页面可提供的顶栏操作 */
export interface IGtmPageActions {
  refresh?: () => Promise<void> | void; // 刷新（保留已提交筛选）
  export?: () => Promise<void> | void; // 导出
}

// 当前激活页面的操作（keep-alive 页面切换时跟随激活状态）
const currentActions = shallowRef<IGtmPageActions | null>(null);

/**
 * 获取当前激活页面注册的顶栏操作
 * @returns {typeof currentActions} 当前操作
 */
export function useCurrentPageActions(): typeof currentActions {
  return currentActions;
}

/**
 * 功能页注册顶栏操作（激活时生效，失活 / 卸载时移除）
 * @param {IGtmPageActions} actions 页面操作
 */
export function useGtmPageActions(actions: IGtmPageActions): void {
  const unregister = (): void => {
    if (currentActions.value === actions) {
      currentActions.value = null;
    }
  };
  onActivated(() => {
    currentActions.value = actions;
  });
  onDeactivated(unregister);
  onBeforeUnmount(unregister);
}
