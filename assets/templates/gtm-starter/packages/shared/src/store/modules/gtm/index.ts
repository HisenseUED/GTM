/*
 * @Description: GTM 全局状态：用户画像、最近对话、待发送的追问问题
 */
import { defineStore } from 'pinia';
import {
  deleteSessionApi,
  getCategoryOptionsApi,
  getChannelOptionsApi,
  getMenuButtonsApi,
  getPinnedSessionIdsApi,
  getSessionPageApi,
  logoutApi,
  pinSessionApi,
  renameSessionApi,
} from '../../../api/gtm';
import {
  ALL_VALUE,
  CHANNEL_CODE_BY_NAME,
  GTM_MENU_CODE,
  GTM_ENABLE_PAGE_PERMISSION,
  GTM_PAGE_PERMISSIONS,
  GTM_PERMISSIONS,
} from '../../../constants/gtm';
import type { GtmPermissionKey } from '../../../constants/gtm';
import { pickDisplayRole } from '../../../utils/gtm-role';
import type {
  IChatSession,
  ICategoryNode,
  IInspectionFilter,
  IMscUserInfo,
  IOption,
  ISsoSession,
} from '../../../types/gtm';

// 侧边栏最近对话条数
export const RECENT_SESSION_SIZE = 10;

interface IGtmState {
  /** msc-front 登录用户（入口鉴权写入） */
  mscUser: IMscUserInfo | null;
  /** GTM 登录会话（职位角色、可见品类、默认品类） */
  ssoSession: ISsoSession | null;
  recentSessions: IChatSession[];
  /** 置顶会话 ID（置顶顺序，最新置顶在前） */
  pinnedIds: string[];
  recentLoading: boolean;
  recentError: boolean;
  /** 最近对话已加载到的页码（侧边栏滚动加载） */
  recentPageNum: number;
  /** 最近对话总条数 */
  recentTotal: number;
  /** 是否正在加载下一页 */
  recentLoadingMore: boolean;
  /** 加载下一页是否失败 */
  recentMoreError: boolean;
  /** 跨页面追问时预置的问题，进入对话页后消费 */
  pendingQuestion: string;
  /** 从每日重点工作跳转巡检时携带的筛选项，进入我品价格巡检后消费 */
  pendingInspectionFilter: Partial<IInspectionFilter> | null;
  siderCollapsed: boolean;
  /** 是否窄屏（浏览器宽度达到最小宽度），侧边栏自动折叠 */
  siderNarrow: boolean;
  /** 窄屏下是否展开悬浮导航 */
  siderFloatingOpen: boolean;
  /** 当前用户在 GTM 菜单下有权限的按钮编码 */
  permissionCodes: string[];
  /** 按钮权限是否已加载（加载完成前不渲染受控页面，避免闪烁与误拦截） */
  permissionLoaded: boolean;
  /** 后端品类树（master-data/categories，含品类细分） */
  categoryTree: ICategoryNode[];
  /** 后端渠道选项（不含「全渠道」，value 为入参值：已知渠道为英文枚举，其余为中文名） */
  channelList: IOption[];
  /** 筛选下拉（品类/渠道）是否已加载 */
  filterOptionsLoaded: boolean;
}

export const useGtmStore = defineStore('gtm-store', {
  state: (): IGtmState => ({
    mscUser: null,
    ssoSession: null,
    recentSessions: [],
    pinnedIds: [],
    recentLoading: false,
    recentError: false,
    recentPageNum: 0,
    recentTotal: 0,
    recentLoadingMore: false,
    recentMoreError: false,
    pendingQuestion: '',
    pendingInspectionFilter: null,
    siderCollapsed: false,
    siderNarrow: false,
    siderFloatingOpen: false,
    permissionCodes: [],
    permissionLoaded: false,
    categoryTree: [],
    channelList: [],
    filterOptionsLoaded: false,
  }),
  getters: {
    // 最近对话是否还有下一页
    recentHasMore: (state): boolean => state.recentSessions.length < state.recentTotal,
    // 默认品类：登录会话只有 1 个可见品类时为该品类，否则为「全部」
    defaultCategory: (state): string =>
      state.ssoSession?.categories?.length === 1 ? state.ssoSession.categories[0] : ALL_VALUE,
    // 用户品类标签：登录会话的默认品类（仅用于用户信息展示，不参与筛选）
    userCategoryTag: (state): string => state.ssoSession?.defaultCategory || '',
    // 职位：多角色时管理员、总经理优先，其余取最靠前的；无角色时回退 msc 用户职位
    userPosition: (state): string => pickDisplayRole(state.ssoSession?.roles) || state.mscUser?.position || '',
    // 是否可切换品类：仅 1 个可见品类时锁定；会话缺失或品类为空时不锁定
    canSwitchCategory: (state): boolean => state.ssoSession?.categories?.length !== 1,
    // 渠道下拉选项（全渠道 + 后端渠道）
    channelOptions: (state): IOption[] => [{ label: '全渠道', value: ALL_VALUE }, ...state.channelList],
    // 判断是否拥有某项权限
    hasPermission:
      (state) =>
      (key: GtmPermissionKey): boolean =>
        state.permissionCodes.includes(GTM_PERMISSIONS[key]),
    // 有权限的功能页面路由名（按导航顺序）
    allowedPages(): string[] {
      return GTM_PAGE_PERMISSIONS.filter((item) => !GTM_ENABLE_PAGE_PERMISSION || this.hasPermission(item.permission)).map(
        (item) => item.route,
      );
    },
  },
  actions: {
    /**
     * 加载按钮权限（对齐 msc-front use-button-permission：接口异常时默认无权限）
     * @returns {Promise<void>} 完成
     */
    async loadPermissions(): Promise<void> {
      if (this.permissionLoaded) {
        return;
      }
      try {
        const buttons = await getMenuButtonsApi(GTM_MENU_CODE);
        this.permissionCodes = (buttons || []).map((item) => item.butCode);
      } catch (error) {
        this.permissionCodes = [];
      } finally {
        this.permissionLoaded = true;
      }
    },

    /**
     * 判断路由是否可访问（不受控页面始终可访问）
     * @param {string} routeName 路由名
     * @returns {boolean} 是否可访问
     */
    canAccessRoute(routeName: string): boolean {
      const page = GTM_PAGE_PERMISSIONS.find((item) => item.route === routeName);
      return !GTM_ENABLE_PAGE_PERMISSION || !page || this.hasPermission(page.permission);
    },

    /**
     * 加载筛选下拉（品类树 + 渠道），已加载则跳过；失败时抛出，由调用方提示
     * @returns {Promise<void>} 完成
     */
    async loadFilterOptions(): Promise<void> {
      if (this.filterOptionsLoaded) {
        return;
      }
      const [categories, channels] = await Promise.all([getCategoryOptionsApi(), getChannelOptionsApi()]);
      this.categoryTree = (categories || []).map((item) => ({
        label: item.name,
        value: item.code,
        children: (item.children || []).map((child) => child.code),
      }));
      // 已知渠道转英文枚举（后端约定），未收录渠道（如「淘天」）直接传中文名
      this.channelList = (channels || []).map((item) => ({
        label: item.name,
        value: CHANNEL_CODE_BY_NAME[item.code] || item.code,
      }));
      this.filterOptionsLoaded = true;
    },

    /**
     * 写入 msc-front 登录用户
     * @param {IMscUserInfo} user 登录用户
     */
    setMscUser(user: IMscUserInfo): void {
      this.mscUser = user;
    },
    /**
     * 写入 GTM 登录会话
     * @param {ISsoSession} session 登录会话
     */
    setSsoSession(session: ISsoSession): void {
      this.ssoSession = session;
    },

    /**
     * 刷新侧边栏最近对话（重新从第 1 页加载）
     * @returns {Promise<void>} 完成
     */
    async loadRecentSessions(): Promise<void> {
      this.recentLoading = true;
      this.recentError = false;
      this.recentMoreError = false;
      try {
        // 置顶列表获取失败不影响会话列表展示
        const [res, pinnedIds] = await Promise.all([
          getSessionPageApi(1, RECENT_SESSION_SIZE),
          getPinnedSessionIdsApi().catch((): string[] => []),
        ]);
        this.recentSessions = res.list;
        this.pinnedIds = pinnedIds;
        this.recentTotal = res.total;
        this.recentPageNum = 1;
      } catch (error) {
        this.recentError = true;
      } finally {
        this.recentLoading = false;
      }
    },

    /**
     * 滚动加载最近对话下一页（追加到列表末尾，按 id 去重，避免新建会话导致分页偏移产生重复项）
     * @returns {Promise<void>} 完成
     */
    async loadMoreRecentSessions(): Promise<void> {
      if (this.recentLoading || this.recentLoadingMore || !this.recentHasMore) {
        return;
      }
      this.recentLoadingMore = true;
      this.recentMoreError = false;
      try {
        const nextPage = this.recentPageNum + 1;
        const res = await getSessionPageApi(nextPage, RECENT_SESSION_SIZE);
        const existIds = new Set(this.recentSessions.map((item) => item.id));
        this.recentSessions = [...this.recentSessions, ...res.list.filter((item) => !existIds.has(item.id))];
        this.recentTotal = res.total;
        this.recentPageNum = nextPage;
        // 后端返回空页时不再继续请求
        if (!res.list.length) {
          this.recentTotal = this.recentSessions.length;
        }
      } catch (error) {
        this.recentMoreError = true;
      } finally {
        this.recentLoadingMore = false;
      }
    },

    /**
     * 置顶 / 取消置顶会话，成功后本地按「置顶优先、更新时间倒序」重排；失败时抛出，由调用方提示
     * @param {string} sessionId 会话 ID
     * @param {boolean} pinned true 置顶，false 取消置顶
     * @returns {Promise<void>} 完成
     */
    async pinSession(sessionId: string, pinned: boolean): Promise<void> {
      await pinSessionApi(sessionId, pinned);
      const rest = this.pinnedIds.filter((id) => id !== sessionId);
      this.pinnedIds = pinned ? [sessionId, ...rest] : rest;
      const pinSet = new Set(this.pinnedIds);
      this.recentSessions = [...this.recentSessions].sort(
        (a, b) => Number(pinSet.has(b.id)) - Number(pinSet.has(a.id)) || b.updatedAt - a.updatedAt,
      );
    },
    /**
     * 重命名会话，成功后同步侧边栏标题；失败时抛出，由调用方提示
     * @param {string} sessionId 会话 ID
     * @param {string} title 新标题
     * @returns {Promise<void>} 完成
     */
    async renameSession(sessionId: string, title: string): Promise<void> {
      const session = await renameSessionApi(sessionId, title);
      this.recentSessions = this.recentSessions.map((item) =>
        item.id === sessionId ? { ...item, title: session.title } : item,
      );
    },
    /**
     * 删除会话，成功后从侧边栏移除；失败时抛出，由调用方提示
     * @param {string} sessionId 会话 ID
     * @returns {Promise<void>} 完成
     */
    async deleteSession(sessionId: string): Promise<void> {
      await deleteSessionApi(sessionId);
      this.recentSessions = this.recentSessions.filter((item) => item.id !== sessionId);
      this.pinnedIds = this.pinnedIds.filter((id) => id !== sessionId);
      this.recentTotal = Math.max(0, this.recentTotal - 1);
    },
    /**
     * 设置跳转巡检时携带的筛选项
     * @param {Partial<IInspectionFilter>} filter 巡检筛选
     */
    setPendingInspectionFilter(filter: Partial<IInspectionFilter>): void {
      this.pendingInspectionFilter = filter;
    },
    /**
     * 取出并清空跳转巡检时携带的筛选项（一次性消费）
     * @returns {Partial<IInspectionFilter>} 巡检筛选，无则为空对象
     */
    consumePendingInspectionFilter(): Partial<IInspectionFilter> {
      const filter = this.pendingInspectionFilter || {};
      this.pendingInspectionFilter = null;
      return filter;
    },
    /**
     * 设置待发送的追问问题
     * @param {string} question 问题
     */
    setPendingQuestion(question: string): void {
      this.pendingQuestion = question;
    },

    /**
     * 取出并清空待发送问题
     * @returns {string} 问题
     */
    consumePendingQuestion(): string {
      const question = this.pendingQuestion;
      this.pendingQuestion = '';
      return question;
    },

    /**
     * 切换侧边栏折叠
     */
    toggleSider(): void {
      if (this.siderNarrow) {
        // 窄屏：切换悬浮导航，不改变常驻的折叠状态
        this.siderFloatingOpen = !this.siderFloatingOpen;
        return;
      }
      this.siderCollapsed = !this.siderCollapsed;
    },

    /**
     * 设置是否处于窄屏（浏览器宽度达到最小宽度），窄屏下侧边栏自动折叠，展开时以悬浮方式覆盖内容
     * @param {boolean} narrow 是否窄屏
     */
    setSiderNarrow(narrow: boolean): void {
      this.siderNarrow = narrow;
      // 回到宽屏时收起悬浮导航
      if (!narrow) {
        this.siderFloatingOpen = false;
      }
    },

    /**
     * 收起悬浮导航
     */
    closeFloatingSider(): void {
      this.siderFloatingOpen = false;
    },

    /**
     * 退出登录：清除本地用户状态并走登录态注销（SSO / 本地账号，见 logoutApi）
     * @returns {Promise<void>} 完成
     */
    async logout(): Promise<void> {
      await logoutApi();
      this.mscUser = null;
      this.ssoSession = null;
      this.recentSessions = [];
      this.pinnedIds = [];
      this.recentPageNum = 0;
      this.recentTotal = 0;
      this.permissionCodes = [];
      this.permissionLoaded = false;
    },
  },
});
