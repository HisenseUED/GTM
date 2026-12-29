import { useChatStore } from '@chatbi/shared/store';

export function useChat() {
  const chatStore = useChatStore();

  const getChatByUuidAndIndex = (uuid: string, index: number) => {
    return chatStore.getChatByUuidAndIndex(uuid, index);
  };

  const addChat = (uuid: string, chat: Chat.Chat) => {
    chatStore.addChatByUuid(uuid, chat);
  };
  const getChatInfo = (uuid: string) => {
    return chatStore.getChatInfoByUuid(uuid);
  };
  const getHistoryByUuid = (uuid: string) => {
    return chatStore.getHistoryByUuid(uuid);
  };

  const updateChat = (uuid: string, index: number, chat: Chat.Chat) => {
    chatStore.updateChatByUuid(uuid, index, chat);
  };

  const updateChatSome = (uuid: string, index: number, chat: Partial<Chat.Chat>) => {
    chatStore.updateChatSomeByUuid(uuid, index, chat);
  };
  const getReplying = (uuid: string) => {
    return chatStore.getReplyingByUuid(uuid);
  };
  const getReplyingTaskId = (uuid: string) => {
    return chatStore.getReplyingTaskIdByUuid(uuid);
  };
  const updateReplying = (uuid: string, replying: string, replyingTaskId: string) => {
    return chatStore.updateReplyingByUuid(uuid, replying, replyingTaskId);
  };
  return {
    addChat,
    updateChat,
    updateChatSome,
    getChatByUuidAndIndex,
    getChatInfo,
    getHistoryByUuid,
    getReplying,
    getReplyingTaskId,
    updateReplying,
  };
}
