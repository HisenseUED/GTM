/**
 * 工作空间项目切换相关的类型定义
 */

/** 项目条目（属于某 workspace） */
export interface ProjectItem {
  /** 项目 ID */
  projectId: string | number;
  /** 项目名称 */
  name: string;
}

/** 工作空间条目（含子项目） */
export interface WorkspaceItem {
  /** 工作空间 ID */
  id: string | number;
  /** 工作空间名称 */
  name: string;
  /** 是否支持切换到该工作空间（无项目维度），false 表示仅展示 */
  supportSwitch?: boolean;
  /** 子项目列表 */
  projects: ProjectItem[];
}

/** 当前选中的 workspace+project 完整信息 */
export interface WorkspaceInfo {
  workspaceId: string | number;
  projectId: string | number;
  workspaceName: string;
  projectName: string;
  roles: string[];
}

/** 接口 1 响应（judata 后端可能用 result 或 data 承载列表） */
export interface WorkspaceListResponse {
  result?: WorkspaceItem[];
  data?: WorkspaceItem[];
}

/** 接口 2 响应 */
export interface SwitchWorkspaceResponse {
  roles?: string[];
  workspace?: { name?: string };
  project?: { name?: string };
}
