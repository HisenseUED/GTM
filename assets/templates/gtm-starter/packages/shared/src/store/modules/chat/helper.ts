import { ss } from '@chatbi/shared/utils/storage';
const env = import.meta.env.VITE_NODE_ENV;
const LOCAL_NAME = 'chatStorage';

export function defaultState(): Chat.ChatState {
  const uuid = 'newChat';
  return {
    active: uuid,
    usingContext: true,
    history: [],
    chat: [],
    pageNum: 1,
    pageSize: 20,
    //history: [{ uuid, title: '新会话', backSession:"",sessionId:"",updateDate:new Date().toISOString().slice(0, 23),isEdit: false }],
    //chat: [{ uuid,backSession:"",sessionId:"", data: [] }],
  };
}

export function getLocalState(): Chat.ChatState {
  // const localState = ss.get(LOCAL_NAME)
  return { ...defaultState() }; //线上
  // return { ...defaultState(), ...localState }
}

export function setLocalState(state: Chat.ChatState) {
  ss.set(LOCAL_NAME, state);
  if (env == 'develop') {
    ss.set(LOCAL_NAME, state);
  }
}
