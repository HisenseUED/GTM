/*
 * @Description: 顶栏标题覆盖：对话页把当前会话标题同步给布局顶栏（新建对话为空，顶栏显示“新对话”）
 */
import { ref } from 'vue';

// 当前会话标题
const chatTitle = ref('');

/**
 * 顶栏会话标题状态
 * @returns {{ chatTitle: typeof chatTitle }} 会话标题
 */
export function useGtmNavTitle(): { chatTitle: typeof chatTitle } {
  return { chatTitle };
}
