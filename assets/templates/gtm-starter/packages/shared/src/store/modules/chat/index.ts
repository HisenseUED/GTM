import { defineStore } from 'pinia';
import { getLocalState, setLocalState } from './helper';
import { getHistory, getSessionList, deleteSession ,getChatRecordsDetail, updateIsLike, feedbackData} from '@chatbi/shared/api/finance';
import { getAnalyseDisabled } from '@chatbi/shared/utils/dataResolve/dataUtil';
import { resolveElapsedSeconds } from '@chatbi/shared/utils/functions/index';
import { ss } from '@chatbi/shared/utils/storage';
import { CHAT_MESSAGE } from '@chatbi/shared/constants/enum';
import { handleLangGraphMessage, resetLangGraphState, serializeLangGraphData } from '@chatbi/shared/utils/sseRequest/langgraphSse';
import { isLangGraphMode } from '@chatbi/shared/constants/config';
interface ChatApi {
  content: string;
  contentType: string;
  createBy: string;
  createDate: string;
  createName: string;
  id: string;
  taskId: string;
  isLike: null | string;
  requestId: string;
  sessionId: string;
  type: string;
  conversationId: string;
  messageId: string;
  updateDate: string;
  extend: Chat.Extend | null;
  /** 本次问答耗时（毫秒），用于历史记录还原思考过程的「已完成 X分X秒」 */
  costTime?: number;
}
/** 会话列表接口（/chat-bi/session/page）返回的单条会话记录 */
interface SessionApiRecord {
  id: string;
  sessionId: string;
  sessionName: string;
  updateDate: string;
}
/** 会话列表接口响应结构 */
interface SessionPageResponse {
  code: number;
  data?: {
    records?: SessionApiRecord[];
  };
}
let _navigateCallback: ((route: { name: string; params: Record<string, string | undefined> }) => void) | null = null;

/** 解析历史记录 extend.guessQuestions（猜你想问），过滤非法项，无有效数据返回 undefined */
function parseExtendGuessQuestions(extend: Chat.Extend | null): string[] | undefined {
  if (!extend || !Array.isArray(extend.guessQuestions)) return undefined;
  const questions = (extend.guessQuestions as unknown[]).filter(
    (q): q is string => typeof q === 'string' && q.trim() !== '',
  );
  return questions.length ? questions : undefined;
}

export function setChatNavigateCallback(cb: (route: { name: string; params: Record<string, string | undefined> }) => void) {
  _navigateCallback = cb;
}

export const useChatStore = defineStore('chat-store', {
  state: (): Chat.ChatState => getLocalState(),
  getters: {
    getChatHistoryByCurrentActive(state: Chat.ChatState) {
      console.log('state.active==', state.active);
      const index = state.history.findIndex((item) => item.uuid === state.active);
      if (index !== -1) return state.history[index];
      return null;
    },

    getChatByUuid(state: Chat.ChatState) {
      return (uuid?: string) => {
        if (uuid) {
          console.log('getChatByUuid', uuid);
          // console.log("state.chat",state.chat)
          return state.chat.find((item) => item.uuid === uuid)?.data ?? [];
        }
        console.log('getChatByUuid 没找到uuid');
        return state.chat.find((item) => item.uuid === state.active)?.data ?? [];
      };
    },
    getChatInfoByUuid(state: Chat.ChatState) {
      return (uuid?: string) => {
        if (uuid) {
          return state.chat.find((item) => item.uuid === uuid) ?? {};
        }

        return state.chat.find((item) => item.uuid === state.active) ?? [];
      };
    },
  },

  actions: {
    setUsingContext(context: boolean) {
      this.usingContext = context;
      this.recordState();
    },
    //更新页码
    setPageNum(num: number) {
      this.pageNum = num;
      this.recordState();
    },
    addHistory(history: Chat.History, message?: string) {
      console.log('addHistory', message);
      this.history.unshift(history);
      this.chat.unshift({ uuid: history.uuid, data: [] });
      this.active = history.uuid;
      this.recordState();
      // this.reloadRoute(history.uuid, message)
    },
    updateHistory(uuid: string, edit: Partial<Chat.History>) {
      const index = this.history.findIndex((item) => item.uuid === uuid);
      if (index !== -1) {
        this.history[index] = { ...this.history[index], ...edit };
        this.recordState();
      }
    },
    deleteHistoryByUuid(uuid: string) {
      if (!uuid) {
        return;
      }
      const historyIndex = this.history.findIndex((item) => item.uuid === uuid);
      if (historyIndex !== -1) {
        this.history.splice(historyIndex, 1);
        this.recordState();
      }
    },

    updateHistoryTitle(uuid: string, title: string) {
      const index = this.history.findIndex((item) => item.uuid === uuid);
      if (index !== -1) {
        this.history[index]['title'] = title;
        this.recordState();
      }
    },
    getReplyingByUuid(uuid: string) {
      if (!uuid) return '';
      let replying: string = '';
      const index = this.history.findIndex((item) => item.uuid === uuid);
      if (index !== -1) {
        if (this.history[index].replying == undefined) {
          replying = '';
        } else {
          replying = this.history[index].replying as string;
        }
      }
      return replying;
    },
    getReplyingTaskIdByUuid(uuid: string) {
      if (!uuid) return '';
      let replyingTask: string = '';
      const index = this.history.findIndex((item) => item.uuid === uuid);
      if (index !== -1) {
        if (this.history[index].replyingTask == undefined) {
          replyingTask = '';
        } else {
          replyingTask = this.history[index].replyingTask as string;
        }
      }
      return replyingTask;
    },
    //uuid:sessionId ,replying:requestId,taskId
    updateReplyingByUuid(uuid: string, replying: string, taskId: string) {
      const index = this.history.findIndex((item) => item.uuid === uuid);
      if (index !== -1) {
        this.history[index]['replying'] = replying;
        this.history[index]['replyingTask'] = taskId;
        this.recordState();
      }
    },
    getHistoryByUuid(uuid: string) {
      return this.history.find((item) => item.uuid == uuid);
    },
    getHistoryPropByUuid(uuid: string, prop: string) {
      const history: Chat.History | undefined = this.getHistoryByUuid(uuid);
      console.log('history', history);
      if (history) {
        if (prop in history) {
          return history[prop as keyof Chat.History];
        }
        return null;
      }
      return null;
    },
    addHistoryList(historyList: Chat.History[]) {
      console.log('addHistoryList');
      this.history = [...historyList];
      // console.log("this.history",this.history)
      this.recordState();
    },

    async deleteHistory(index: number) {
      this.history.splice(index, 1);
      this.chat.splice(index, 1);

      if (this.history.length === 0) {
        this.active = null;
        this.reloadRoute();
        return;
      }

      if (index > 0 && index <= this.history.length) {
        const uuid = this.history[index - 1].uuid;
        this.active = uuid;
        this.reloadRoute(uuid);
        return;
      }

      if (index === 0) {
        if (this.history.length > 0) {
          const uuid = this.history[0].uuid;
          this.active = uuid;
          this.reloadRoute(uuid);
        }
      }

      if (index > this.history.length) {
        const uuid = this.history[this.history.length - 1].uuid;
        this.active = uuid;
        this.reloadRoute(uuid);
      }
    },
    async setActiveNotReload(uuid: string) {
      this.active = uuid;
    },
    async setActive(uuid: string) {
      console.log('setActive', uuid);
      this.active = uuid;
      return await this.reloadRoute(uuid);
    },

    getChatByUuidAndIndex(uuid: string, index: number) {
      if (!uuid || uuid === '0') {
        if (this.chat.length) return this.chat[0].data[index];
        return null;
      }
      const chatIndex = this.chat.findIndex((item) => item.uuid === uuid);
      if (chatIndex !== -1) return this.chat[chatIndex].data[index];
      return null;
    },

    addChatByUuid(uuid: string, chat: Chat.Chat) {
      console.log('addChatByUuid');
      if (!uuid || uuid === '0') {
        if (this.history.length === 0) {
          const uuid = Date.now().toString();
          this.history.push({ uuid, title: chat.text, isEdit: false });
          this.chat.push({ uuid, data: [chat] });
          this.active = uuid;
          this.recordState();
        } else {
          this.chat[0].data.push(chat);
          if (this.history[0].title === '新会话') this.history[0].title = chat.text;
          this.recordState();
        }
      }
      const index = this.chat.findIndex((item) => item.uuid === uuid);
      // console.log("addChatByUuid==",uuid,index,this.history[index])
      if (index !== -1) {
        console.log('新会话');
        this.chat[index].data.push(chat);
        // console.log("addChatByUuid==",uuid,index,this.history[index])
        if (this.history[index]?.title === '新会话') this.history[index].title = chat.text;
        this.recordState();
      }
    },
    addChatDataByUuid(uuid: string, sessionId: string, backSession: string, chatData: []) {
      const index = this.chat.findIndex((item) => item.uuid === uuid);
      if (index !== -1) {
        this.chat[index].data = chatData;
      } else {
        this.chat.push({ uuid, sessionId, backSession, data: chatData });
      }
      this.recordState();
    },

    updateChatByUuid(uuid: string, index: number, chat: Chat.Chat) {
      if (!uuid || uuid === '0') {
        if (this.chat.length) {
          if (index < 0 || index >= this.chat[0].data.length) return;
          this.chat[0].data[index] = chat;
          this.recordState();
        }
        return;
      }

      const chatIndex = this.chat.findIndex((item) => item.uuid === uuid);
      if (chatIndex !== -1) {
        if (index < 0 || index >= this.chat[chatIndex].data.length) return;
        this.chat[chatIndex].data[index] = chat;
        this.recordState();
      }
    },

    updateChatSomeByUuid(uuid: string, index: number, chat: Partial<Chat.Chat>) {
      if (!uuid || uuid === '0') {
        if (this.chat.length) {
          if (index < 0 || index >= this.chat[0].data.length) return;
          this.chat[0].data[index] = { ...this.chat[0].data[index], ...chat };
          this.recordState();
        }
        return;
      }

      const chatIndex = this.chat.findIndex((item) => item.uuid === uuid);
      if (chatIndex !== -1) {
        if (index < 0 || index >= this.chat[chatIndex].data.length) return;
        this.chat[chatIndex].data[index] = { ...this.chat[chatIndex].data[index], ...chat };
        this.recordState();
      }
    },
    //根据Uuid，删除整个chat记录
    deleteChatsByUuid(uuid: string) {
      if (!uuid) {
        return;
      }
      const chatIndex = this.chat.findIndex((item) => item.uuid === uuid);
      if (chatIndex !== -1) {
        // this.chat.splice(chatIndex,1)
        this.chat[chatIndex].data = [];
        this.recordState();
      }
    },
    deleteChatByUuid(uuid: string, index: number) {
      if (!uuid || uuid === '0') {
        if (this.chat.length) {
          this.chat[0].data.splice(index, 1);
          this.recordState();
        }
        return;
      }

      const chatIndex = this.chat.findIndex((item) => item.uuid === uuid);
      if (chatIndex !== -1) {
        this.chat[chatIndex].data.splice(index, 1);
        this.recordState();
      }
    },

    clearChatByUuid(uuid: string) {
      if (!uuid || uuid === '0') {
        if (this.chat.length) {
          this.chat[0].data = [];
          this.recordState();
        }
        return;
      }

      const index = this.chat.findIndex((item) => item.uuid === uuid);
      if (index !== -1) {
        this.chat[index].data = [];
        this.recordState();
      }
    },

    async reloadRoute(uuid?: string, message?: string) {
      this.recordState();
      if (message) {
        ss.set(CHAT_MESSAGE, message);
      }
      if (!_navigateCallback) {
        console.error('[chatStore.reloadRoute] navigate callback NOT registered');
        return;
      }
      _navigateCallback({ name: 'Chat', params: { uuid } });
    },
    async getSessionListFun(pageSize: number, pageNum: number, type?: string) {
      let historyList: Chat.History[] = [];
      await getSessionList(pageSize, pageNum).then((res: any) => {
        if (res.code === 200) {
          if (!res.data || !res.data.records || res.data.records.length === 0) {
            return historyList;
          }
          historyList = res.data.records.map((item: SessionApiRecord) => {
            return {
              title: item.sessionName,
              isEdit: false,
              uuid: item.sessionId, //changeUUid
              backSession: item.id,
              sessionId: item.sessionId,
              updateDate: item.updateDate,
            };
          });
          if (type !== 'noSave') {
            if (historyList.length > 0) {
              const history = [...this.history, ...historyList];
              // 根据 uuid 去重
              const uniqueHistory = [];
              const uuidSet = new Set();
              for (const item of history) {
                if (!uuidSet.has(item.uuid)) {
                  uuidSet.add(item.uuid);
                  uniqueHistory.push(item);
                }
              }
              this.addHistoryList(uniqueHistory);
            }
          }

          // console.log("chatStore.history",this.history)
          // const tourHistory = this.getHistoryByUuid('tour')
          //处理引导历史
          // if(tourHistory){
          //   historyList = [tourHistory,...historyList]
          // }
          // this.addHistoryList(historyList)
        }
      });
      return historyList;
    },
    /**
     * 刷新会话列表首页（对话结束后更新排序与更新时间）。
     *
     * 与 getSessionListFun 的区别：
     * - getSessionListFun 面向"分页追加"，按 uuid 去重时保留已有旧记录，
     *   因此已存在会话的 updateDate / title 不会被接口最新值覆盖，侧边栏时间分组和排序不会变化；
     * - 本方法以接口首页数据为准覆盖同 uuid 记录，并把首页数据放到列表最前，
     *   刚刚对话过的会话即可回到"今天"分组顶部；
     * - 本地已滚动加载的后续分页会话保留在其后，避免刷新后丢数据；
     * - 合并时保留 replying / replyingTask / isEdit 等前端临时状态，不影响正在回复的会话。
     */
    async refreshSessionListFun(pageSize: number = 20) {
      const res = (await getSessionList(pageSize, 1)) as SessionPageResponse;
      if (res?.code !== 200) return [];
      const records = res.data?.records ?? [];
      const freshList: Chat.History[] = records.map((item) => {
        const local = this.history.find((localItem) => localItem.uuid === item.sessionId);
        return {
          ...(local ?? {}),
          title: item.sessionName,
          isEdit: local?.isEdit ?? false,
          uuid: item.sessionId,
          backSession: item.id,
          sessionId: item.sessionId,
          updateDate: item.updateDate,
        };
      });
      const freshUuidSet = new Set(freshList.map((item) => item.uuid));
      const restHistory = this.history.filter((item) => !freshUuidSet.has(item.uuid));
      this.addHistoryList([...freshList, ...restHistory]);
      return freshList;
    },
    //获取某个session的历史记录API
    async getHistoryFun(uuid: string) {
      await getHistory(uuid).then((res: any) => {
        if (res.code !== 200) {
          return;
        }
        if (!res.data.length) {
          this.addChatDataByUuid(uuid, uuid, '', []);
          return;
        }
        console.log('getHistoryFun', res.data);
        let chatData: Chat.Chat[] = [];
        if (!isLangGraphMode) {
          chatData = res.data.map((item: ChatApi, index: number) => {
            return {
              dateTime: item.updateDate,
              createDate: item.createDate,
              text: item.content,
              contentType: item.contentType,
              requestId: item.requestId,
              taskId: item.taskId,
              conversationId: item.conversationId,
              messageId: item.messageId,
              type: item.type,
              inversion: item.type == '0' || item.type == '3', // 0,问题，1，回答，2，归因,3，澄清问题 4，澄清的答案
              clarifyDisabled: true, // 澄清的问题是否可点击
              analyseDisableds: getAnalyseDisabled(item.extend),
              requestOptions: {
                prompt: item.type == '0' ? item.content : index > 0 ? res.data[index - 1].content : '',
                options: null,
              },
              isLike: item.isLike,
              lastRequestId: item.type == '2' ? item.extend?.lastRequestId : item.type == '1' ? item.requestId : '',
            };
          });
        } else {
          chatData = res.data.map((item: ChatApi, index: number) => {
            if (item.type == '0' || item.type == '3') {
              //问题映射
              return {
                dateTime: item.updateDate,
                text: item.content,
                contentType: item.contentType,
                requestId: item.requestId,
                taskId: item.taskId,
                conversationId: item.conversationId,
                messageId: item.messageId,
                type: item.type,
                inversion: true,
                clarifyDisabled: true,
                analyseDisableds: getAnalyseDisabled(item.extend),
                requestOptions: {
                  prompt: item.type == '0' ? item.content : index > 0 ? res.data[index - 1].content : '',
                  options: null,
                },
                isLike: item.isLike,
                lastRequestId: item.type == '2' ? item.extend?.lastRequestId : item.type == '1' ? item.requestId : '',
              };
            } else {
              //回复映射
              resetLangGraphState();
              const result = handleLangGraphMessage({ data: item.content });
              console.log('result', result);
              if (result) {
                const serialized = serializeLangGraphData(result);
                console.log('serialized', serialized);
                return {
                  dateTime: item.updateDate,
                  createDate: item.createDate,
                  text: '',
                  contentType: item.contentType,
                  requestId: item.requestId,
                  taskId: item.taskId,
                  conversationId: item.conversationId,
                  messageId: item.messageId,
                  type: item.type,
                  inversion: false,
                  processedMessages: serialized.processedMessages,
                  interrupt: serialized.interrupt,
                  actionRequestsMap: serialized.actionRequestsMap,
                  reviewConfigsMap: serialized.reviewConfigsMap,
                  guessQuestions: parseExtendGuessQuestions(item.extend) || serialized.guessQuestions,
                  // 思考耗时：历史记录的 content 里没有 end 帧，优先取接口 costTime（毫秒）
                  elapsedSeconds: resolveElapsedSeconds(serialized.elapsedSeconds, item.costTime),
                  requestOptions: {
                    prompt: item.type == '0' ? item.content : index > 0 ? res.data[index - 1].content : '',
                    options: null,
                  },
                   isLike: item.isLike,
                  extend: item.extend,
                };
              } else {
                return {
                  dateTime: item.updateDate,
                  createDate: item.createDate,
                  text: item.content,
                  contentType: item.contentType,
                  requestId: item.requestId,
                  taskId: item.taskId,
                  conversationId: item.conversationId,
                  messageId: item.messageId,
                  type: item.type,
                  inversion: item.type == '0' || item.type == '3', // 0,问题，1，回答，2，归因,3，澄清问题 4，澄清的答案
                  clarifyDisabled: true, // 澄清的问题是否可点击
                  analyseDisableds: getAnalyseDisabled(item.extend),
                  requestOptions: {
                    prompt: item.type == '0' ? item.content : index > 0 ? res.data[index - 1].content : '',
                    options: null,
                  },
                  extend: item.extend,
                  isLike: item.isLike,
                  guessQuestions: parseExtendGuessQuestions(item.extend),
                  lastRequestId: item.type == '2' ? item.extend?.lastRequestId : item.type == '1' ? item.requestId : '',
                };
              }
            }
          });
          console.log('chatData', chatData);
        }
        this.addChatDataByUuid(uuid, uuid, res.data[0].id, chatData);
      });
    },
    //删除历史记录
    async deleteSessionFun(sessionIds: string[]) {
      console.log('deleteSessionFun', sessionIds, this.active);
      return await deleteSession({ sessionIds }).then((res: any) => {
        console.log('handleDeleteConfirm', res);
        if (sessionIds.includes(this.active)) {
          this.active = 'newChat';
          this.reloadRoute('newChat');
        }
        // 通过uuid删除会话
        sessionIds.forEach((sessionId) => {
          this.deleteHistoryByUuid(sessionId);
        });
        if (this.history.length < this.pageSize) {
          //当前历史会话不足20条，重新获取第一页
          console.log('当前历史记录不足PageSize，重新拉取');
          this.pageNum = 1;
          this.getSessionListFun(this.pageSize, this.pageNum);
        }
      });
    },
    //获取问答详情
    async getChatRecordsDetail(sessionId: string, requestId: string, type: number) {
      const params = { sessionId, requestId ,type};
      const res = await getChatRecordsDetail(params);
      return res.data?.[0] || null;

      },
    // 切换点赞/点踩状态
    async toggleLike(params: { requestId: string; sessionId: string; isLike: string }) {
      await updateIsLike(params);
      // 同步更新 store 中对应消息的 isLike，避免切换会话后状态丢失
      const chatIndex = this.chat.findIndex((item) => item.uuid === params.sessionId);
      if (chatIndex !== -1) {
        const msgIndex = this.chat[chatIndex].data.findIndex(
          (item) => item.requestId === params.requestId,
        );
        if (msgIndex !== -1) {
          this.chat[chatIndex].data[msgIndex].isLike = params.isLike;
          this.recordState();
        }
      }
    },
    // 提交反馈
    async submitFeedback(data: Record<string, unknown>) {
      return feedbackData(data);
    },
    recordState() {
      // setLocalState(this.$state);
    },
  },
});
