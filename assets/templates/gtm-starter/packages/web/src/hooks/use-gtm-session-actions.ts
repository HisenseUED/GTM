/*
 * @Description: 历史对话操作：置顶 / 取消置顶、重命名、删除（含二次确认），操作结果统一提示
 */
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useMessage } from 'naive-ui';
import { getSessionActionError } from '@chatbi/shared/composables/gtm/get-session-action-error';
import { GTM_ROUTES } from '@chatbi/shared/constants/gtm';
import { useGtmStore } from '@chatbi/shared/store/modules/gtm';
import type { IChatSession } from '@chatbi/shared/types/gtm';
import { useGtmDeleteConfirm } from '@/hooks/use-gtm-delete-confirm';

export function useGtmSessionActions() {
  const gtmStore = useGtmStore();
  const route = useRoute();
  const router = useRouter();
  const message = useMessage();
  const deleteConfirm = useGtmDeleteConfirm();
  // 重命名弹窗显隐
  const renameVisible = ref(false);
  // 重命名目标会话
  const renameTarget = ref<IChatSession | null>(null);
  // 重命名提交中
  const renameLoading = ref(false);

  /**
   * 置顶 / 取消置顶
   * @param {IChatSession} session 会话
   * @param {boolean} pinned true 置顶，false 取消置顶
   * @returns {Promise<void>} 完成
   */
  async function togglePin(session: IChatSession, pinned: boolean): Promise<void> {
    try {
      await gtmStore.pinSession(session.id, pinned);
    } catch (error) {
      message.error(getSessionActionError(error, pinned ? 'pin' : 'unpin'));
    }
  }

  /**
   * 打开重命名弹窗
   * @param {IChatSession} session 会话
   */
  function openRename(session: IChatSession): void {
    renameTarget.value = session;
    renameVisible.value = true;
  }

  /**
   * 提交重命名（标题未变化时直接关闭）
   * @param {string} title 新标题
   * @returns {Promise<void>} 完成
   */
  async function submitRename(title: string): Promise<void> {
    const target = renameTarget.value;
    if (!target || renameLoading.value) {
      return;
    }
    if (title === target.title) {
      renameVisible.value = false;
      return;
    }
    renameLoading.value = true;
    try {
      await gtmStore.renameSession(target.id, title);
      renameVisible.value = false;
    } catch (error) {
      message.error(getSessionActionError(error, 'rename'));
    } finally {
      renameLoading.value = false;
    }
  }

  /**
   * 删除会话（二次确认；删除当前会话后回到新对话）
   * @param {IChatSession} session 会话
   */
  function confirmDelete(session: IChatSession): void {
    deleteConfirm.confirmDelete({
      content: `确定删除「${session.title}」吗？删除后无法恢复。`,
      onConfirm: async () => {
        try {
          await gtmStore.deleteSession(session.id);
        } catch (error) {
          // 删除失败（如 409 会话正在停止）保留列表项并提示
          message.error(getSessionActionError(error, 'delete'));
          return false;
        }
        if (route.name === GTM_ROUTES.chat && String(route.params.id || '') === session.id) {
          router.push({ name: GTM_ROUTES.chat, query: { t: String(Date.now()) } });
        }
        return true;
      },
    });
  }
  return { renameVisible, renameTarget, renameLoading, togglePin, openRename, submitRename, confirmDelete };
}
