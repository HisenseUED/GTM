import { defineStore } from 'pinia';
import { reactive } from 'vue';
import {
  getWorkspaceProjectList,
  setWorkspaceProject,
} from '@chatbi/shared/api/workspace';
import {
  parseStandaloneParams,
} from '@chatbi/shared/composables/useStandalone';
import type {
  WorkspaceItem,
  WorkspaceInfo,
  SwitchWorkspaceResponse,
} from './helper';

interface WorkspaceState {
  /** 接口 1 返回的树形工作空间列表（每项含 projects 子数组） */
  workspaceList: WorkspaceItem[];
  /** 当前选中的 workspace+project 完整信息（含 name/roles） */
  currentWorkspaceInfo: WorkspaceInfo | null;
}

/**
 * workspaceStore
 *
 * 管理：
 *   - workspaceList：树形工作空间+项目列表（启动时预加载）
 *   - currentWorkspaceInfo：当前 workspace+project 信息（从 URL 同步 + 切换后更新）
 *
 * actions：
 *   - loadWorkspaceList()：调接口 1，预加载列表，并自动 syncCurrentFromUrl
 *   - switchWorkspaceProject({workspaceId, projectId})：调接口 2，更新 currentWorkspaceInfo
 *   - syncCurrentFromUrl()：根据 URL workspaceId/wsProjectId 从 workspaceList 查 name 填充 currentWorkspaceInfo
 */
export const useWorkspaceStore = defineStore('workspace-store', () => {
  const state = reactive<WorkspaceState>({
    workspaceList: [],
    currentWorkspaceInfo: null,
  });

  /**
   * 加载 workspace+project 列表（启动时预加载）
   * 失败时 workspaceList 保持空数组，currentWorkspaceInfo 保持 null
   */
  async function loadWorkspaceList(): Promise<void> {
    try {
      const res: any = await getWorkspaceProjectList();
      console.log('[workspace] getWorkspaceProjectList 原始响应', res);
      // 兼容多种后端响应结构：
      //   { result: [...] }
      //   { data: { result: [...] } }
      //   { data: [...] }
      //   { data: { data: [...] } }
      const list =
        res?.result ||
        res?.data?.result ||
        (Array.isArray(res?.data) ? res.data : null) ||
        res?.data?.data ||
        [];
      state.workspaceList = Array.isArray(list) ? list : [];
      console.log('[workspace] workspaceList 解析结果', state.workspaceList);
      syncCurrentFromUrl();
    } catch (err) {
      console.error('[workspace] loadWorkspaceList 失败', err);
      state.workspaceList = [];
      state.currentWorkspaceInfo = null;
    }
  }

  /**
   * 切换当前 workspace+project
   *
   * 后端 Set-Cookie 副作用由接口 2 完成，前端调用方（MobileSider）负责：
   *   - 等待此函数返回
   *   - 更新 URL workspaceId/wsProjectId
   *   - 触发 window.location.reload()
   */
  async function switchWorkspaceProject(params: {
    workspaceId: string | number;
    projectId: string | number;
  }): Promise<WorkspaceInfo | null> {
    const res = (await setWorkspaceProject(params)) as SwitchWorkspaceResponse | undefined;
    const data = res || {};
    const workspaceInList = state.workspaceList.find(
      (w) => String(w.id) === String(params.workspaceId),
    );
    const projectInList = workspaceInList?.projects?.find(
      (p) => String(p.projectId) === String(params.projectId),
    );

    const workspaceInfo: WorkspaceInfo = {
      workspaceId: params.workspaceId,
      projectId: params.projectId,
      workspaceName: data.workspace?.name || workspaceInList?.name || '',
      projectName: data.project?.name || projectInList?.name || '',
      roles: data.roles || [],
    };
    state.currentWorkspaceInfo = workspaceInfo;
    return workspaceInfo;
  }

  /**
   * 从 URL workspaceId/wsProjectId 同步 currentWorkspaceInfo
   * 仅填充 name 信息（不调接口 2，不切换 cookie）
   */
  function syncCurrentFromUrl(): void {
    const params = parseStandaloneParams();
    const wsId = params.workspaceId;
    const projId = params.wsProjectId;
    if (!wsId) {
      state.currentWorkspaceInfo = null;
      return;
    }
    const ws = state.workspaceList.find((w) => String(w.id) === String(wsId));
    if (!ws) {
      state.currentWorkspaceInfo = null;
      return;
    }
    const proj = ws.projects?.find((p) => String(p.projectId) === String(projId));
    state.currentWorkspaceInfo = {
      workspaceId: wsId,
      projectId: projId,
      workspaceName: ws.name || '',
      projectName: proj?.name || '',
      roles: [],
    };
  }

  /**
   * 校验 URL 的 workspaceId/projectId 是否在列表中，
   * 不在则自动选定第一个【有项目】的工作空间 + 其首个项目。
   *
   * 返回最终应该使用的 { workspaceId, projectId }：
   *   - URL 项目有效（工作空间存在且含该项目）→ 沿用 URL 值，needSwitch=false
   *   - URL 项目无效但有可用项目 → 第一个有项目的工作空间 + 其首个项目，needSwitch=true
   *   - 所有工作空间均无项目 → { '', '', false }，交上层 throw no_workspace 兜底
   *   - workspaceList 为空 → 返回 URL 原值，needSwitch=false（交上层兜底）
   *
   * 永不在任何分支返回 projectId='0'（业务上不存在"仅工作空间"上下文）。
   * 若返回值与 URL 原始值不同，调用方需调 switchWorkspaceProject 切换 cookie + 更新 URL。
   *
   * 必须在 loadWorkspaceList 之后调用（依赖 workspaceList 已填充）。
   */
  function validateAndAutoSelect(urlWorkspaceId: string, urlProjectId: string): {
    workspaceId: string;
    projectId: string;
    needSwitch: boolean;
  } {
    if (state.workspaceList.length === 0) {
      return { workspaceId: urlWorkspaceId, projectId: urlProjectId, needSwitch: false };
    }

    const ws = state.workspaceList.find((w) => String(w.id) === String(urlWorkspaceId));
    if (ws && ws.projects?.some((p) => String(p.projectId) === String(urlProjectId))) {
      return { workspaceId: urlWorkspaceId, projectId: urlProjectId, needSwitch: false };
    }

    // URL 项目无效 → 选第一个【有项目】的工作空间 + 其首个项目（永不产 '0'）
    const firstWsWithProject = state.workspaceList.find(
      (w) => w.projects && w.projects.length > 0,
    );
    if (!firstWsWithProject) {
      // 所有工作空间均无项目 → 返回空值，交上层 throw no_workspace 兜底
      return { workspaceId: '', projectId: '', needSwitch: false };
    }
    const newWsId = String(firstWsWithProject.id);
    const newProjId = String(firstWsWithProject.projects[0].projectId);
    console.log('[workspace] URL 项目不在列表中，自动选定', { newWsId, newProjId });
    return { workspaceId: newWsId, projectId: newProjId, needSwitch: true };
  }

  return {
    state,
    loadWorkspaceList,
    switchWorkspaceProject,
    syncCurrentFromUrl,
    validateAndAutoSelect,
  };
});

export function useWorkspaceStoreWithout(): ReturnType<typeof useWorkspaceStore> {
  return useWorkspaceStore();
}
