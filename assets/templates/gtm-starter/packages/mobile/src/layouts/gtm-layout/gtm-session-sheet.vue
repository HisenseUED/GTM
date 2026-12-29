<template>
  <!-- 操作面板：置顶 / 重命名 / 删除 -->
  <van-action-sheet
    v-model:show="sheetVisible"
    :actions="actions"
    cancel-text="取消"
    close-on-click-action
    teleport="body"
  />
  <!-- 重命名弹窗 -->
  <van-dialog
    v-model:show="renameVisible"
    title="重命名对话"
    show-cancel-button
    teleport="body"
    :before-close="handleRenameClose"
  >
    <van-field
      v-model="renameValue"
      :maxlength="SESSION_TITLE_MAX"
      show-word-limit
      placeholder="请输入对话名称"
      aria-label="对话名称"
    />
  </van-dialog>
</template>
<script setup lang="ts">
/*
 * @Description: 移动端历史对话操作：长按后底部弹出操作面板（置顶 / 取消置顶、重命名、删除），重命名与删除各带二次弹窗
 */
import { computed, ref } from 'vue';
import { showToast } from 'vant';
import type { ActionSheetAction } from 'vant';
import { useRoute, useRouter } from 'vue-router';
import { getSessionActionError } from '@chatbi/shared/composables/gtm/get-session-action-error';
import { GTM_DANGER_COLOR, GTM_ROUTES, SESSION_TITLE_MAX } from '@chatbi/shared/constants/gtm';
import { useGtmStore } from '@chatbi/shared/store/modules/gtm';
import type { IChatSession } from '@chatbi/shared/types/gtm';
import { showDeleteConfirm } from '@/utils/gtm-delete-confirm';
const emit = defineEmits<{
  (e: 'navigate'): void;
}>();
const route = useRoute();
const router = useRouter();
const gtmStore = useGtmStore();
// 操作面板显隐
const sheetVisible = ref(false);
// 重命名弹窗显隐
const renameVisible = ref(false);
// 重命名输入值
const renameValue = ref('');
// 当前操作的会话
const target = ref<IChatSession | null>(null);
// 当前会话是否已置顶
const isPinned = computed(() => !!target.value && gtmStore.pinnedIds.includes(target.value.id));
// 操作面板选中的会话 ID（面板展开期间用于高亮列表项）
const targetId = computed(() => (sheetVisible.value ? target.value?.id || '' : ''));
// 操作面板选项
const actions = computed<ActionSheetAction[]>(() => [
  { name: isPinned.value ? '取消置顶' : '置顶', callback: handlePin },
  { name: '重命名', callback: openRename },
  { name: '删除', color: GTM_DANGER_COLOR, callback: confirmDelete },
]);
/**
 * 打开操作面板
 * @param {IChatSession} session 会话
 */
function open(session: IChatSession): void {
  target.value = session;
  sheetVisible.value = true;
}
/**
 * 置顶 / 取消置顶
 * @returns {Promise<void>} 完成
 */
async function handlePin(): Promise<void> {
  const current = target.value;
  if (!current) {
    return;
  }
  const pinned = !isPinned.value;
  try {
    await gtmStore.pinSession(current.id, pinned);
  } catch (error) {
    showToast(getSessionActionError(error, pinned ? 'pin' : 'unpin'));
  }
}
/**
 * 打开重命名弹窗并回填当前标题
 */
function openRename(): void {
  renameValue.value = target.value?.title || '';
  renameVisible.value = true;
}
/**
 * 重命名弹窗关闭拦截：确认时校验并提交，失败保持弹窗打开
 * @param {string} action 点击的按钮（confirm / cancel）
 * @returns {Promise<boolean>} 是否允许关闭
 */
async function handleRenameClose(action: string): Promise<boolean> {
  const current = target.value;
  if (action !== 'confirm' || !current) {
    return true;
  }
  const title = renameValue.value.trim();
  if (!title) {
    showToast('对话名称不能为空');
    return false;
  }
  if (title === current.title) {
    return true;
  }
  try {
    await gtmStore.renameSession(current.id, title);
    return true;
  } catch (error) {
    showToast(getSessionActionError(error, 'rename'));
    return false;
  }
}
/**
 * 删除二次确认；删除当前会话后回到新对话并关闭抽屉
 */
function confirmDelete(): void {
  const current = target.value;
  if (!current) {
    return;
  }
  showDeleteConfirm({
    message: `确定删除「${current.title}」吗？删除后无法恢复。`,
    beforeConfirm: async () => {
      try {
        await gtmStore.deleteSession(current.id);
        return true;
      } catch (error) {
        showToast(getSessionActionError(error, 'delete'));
        return false;
      }
    },
  })
    .then(() => {
      if (route.name === GTM_ROUTES.chat && String(route.params.id || '') === current.id) {
        router.push({ name: GTM_ROUTES.chat, query: { t: String(Date.now()) } });
        emit('navigate');
      }
    })
    .catch(() => undefined);
}
defineExpose({ open, targetId });
</script>
