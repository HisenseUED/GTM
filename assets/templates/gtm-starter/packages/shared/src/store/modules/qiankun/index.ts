import { defineStore } from 'pinia';
import { reactive, readonly } from 'vue';
import { forOwn } from 'lodash';
import { qiankunWindow } from 'vite-plugin-qiankun/dist/helper';
import { currentSource } from '@chatbi/shared/constants/config';

/**
 * 从 chatBIConfigs.entrys 中按 source 匹配 entryList
 * source 未匹配则返回空对象（全部隐藏）
 */
function resolveEntryList(): Record<string, any> {
  const entrys = qiankunWindow.chatBIConfigs?.entrys || [];
  const matched = entrys.find((e: any) => e.source === currentSource);
  const result = matched?.entryList || {};
  if (Object.keys(result).length === 0) {
    console.warn('[qiankun] entryList resolved to empty', {
      source: currentSource,
      hasConfigs: !!qiankunWindow.chatBIConfigs,
    });
  }
  return result;
}

export const useQiankunStore = defineStore('qiankunStatus', () => {
  const state: any = reactive({
    goLogin: null as (() => void) | null,
    goRoute: null as ((route: { fullPath: string }) => void) | null,
    baseInfo: {},
    userAgentAuthList: { menus: [], functions: [] },
    userList: {
      editUsers: [],
      releaseUsers: [],
    },
    workspaceId: '',
    wsProjectId: 0,
    entryList: resolveEntryList(),
    standaloneReady: false,
  });

  /** qiankun 子应用模式：从主应用 props 加载数据 */
  const loadQiankunStore = (props: any) => {
    forOwn(props.appStore.state, (value, key) => {
      state[key] = props.appStore.state[key];
    });
    state.entryList = resolveEntryList();
    // console.log('qiankunStore', state);
  };

  /** 独立模式：直接将数据合并到 state */
  const loadStandaloneStore = (data: Record<string, any>) => {
    forOwn(data, (value, key) => {
      state[key] = value;
    });
    console.log('standaloneStore', state);
  };

  return { state: readonly(state), loadQiankunStore, loadStandaloneStore };
});
