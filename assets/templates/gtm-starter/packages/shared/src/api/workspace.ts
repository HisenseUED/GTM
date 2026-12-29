import axios from '@chatbi/shared/lib/api.request';
import type {
  WorkspaceItem,
  WorkspaceListResponse,
  SwitchWorkspaceResponse,
} from '@chatbi/shared/store/modules/workspace/helper';

/**
 * 工作空间项目切换相关接口
 *
 * 接口契约（沿用 dataspherestudio-frontend 后端，judata 共用一套鉴权体系）：
 *   - GET /judataram/user/projects
 *     拉取当前用户有权限的工作空间+项目列表（树形）
 *   - GET /dss/framework/workspace/workspaces/{workspaceId}/{projectId}
 *     切换当前 workspace+project，后端通过 Set-Cookie 写入业务 token
 *
 * 完整 URL 前缀由 axios baseURL（VITE_AI_APP_API_URL=/api/rest_j/v1）自动拼接
 */

/**
 * 拉取当前用户有权限的工作空间+项目列表
 * 完整路径：GET /api/rest_j/v1/judataram/user/projects
 */
export const getWorkspaceProjectList: any = () => {
  return axios.request({
    url: '/judataram/user/projects',
    method: 'GET',
  });
};

/**
 * 切换当前 workspace+project
 *
 * 后端副作用：写入新的业务 cookie（系统端把空间项目及用户信息写入 cookies），
 * 后续业务接口通过同源 cookie 自动携带新的 workspaceId/projectId/userId。
 *
 * 完整路径：GET /api/rest_j/v1/dss/framework/workspace/workspaces/{workspaceId}/{projectId}
 *
 * 注：projectId 为 0 时表示切换到工作空间级别（不带项目）
 */
export const setWorkspaceProject: any = (params: {
  workspaceId: string | number;
  projectId: string | number;
}) => {
  return axios.request({
    url: `/dss/framework/workspace/workspaces/${params.workspaceId}/${params.projectId}`,
    method: 'GET',
  });
};

export type { WorkspaceItem, WorkspaceListResponse, SwitchWorkspaceResponse };
