type AppStoreState = {
  goLogin?: () => void | undefined;
  headerHeight?: string;
  isAdmin?: boolean;
  baseInfo?: object;
  subAppConfigs?: object;
  userAgentAuthList?: { menus: string[]; functions: string[] };
  workspaceId?: string | number;
  wsProjectId?: string | number;
  [key: string]: any;
};

type AppStore = {
  state: AppStoreState;
};

export type MasterAppProps = {
  container?: HTMLElement;
  appName?: string;
  appStore: AppStore;
};
