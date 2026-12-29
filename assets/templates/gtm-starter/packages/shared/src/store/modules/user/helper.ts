import { ss } from '@chatbi/shared/utils/storage';

const LOCAL_NAME = 'userStorage';

export interface UserInfo {
  avatar: string;
  name: string;
  description: string;
  ID: string;
}

export interface UserState {
  userInfo: UserInfo;
}

export function defaultSetting(): UserState {
  return {
    userInfo: {
      // avatar: 'https://raw.githubusercontent.com/Chanzhaoyu/chatgpt-web/main/src/assets/avatar.jpg',
      avatar: '',
      name: '',
      ID: '',
      description: '',
    },
  };
}

export function getLocalState(): UserState {
  const localSetting: UserState | undefined = ss.get(LOCAL_NAME);
  return { ...defaultSetting(), ...localSetting };
}

export function setLocalState(setting: UserState): void {
  ss.set(LOCAL_NAME, setting);
}
