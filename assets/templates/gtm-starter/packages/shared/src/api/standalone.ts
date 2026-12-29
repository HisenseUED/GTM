import axios from '@chatbi/shared/lib/api.request';
import { fimaSystem, isFinancialAI } from '@chatbi/shared/constants/config';

/** 查询菜单功能项权限 */
export const queryUserMenus: any = () => {
  return axios.request({
    url: '/dataplan/metric/permission/query/queryUserMenus',
    method: 'get',
  });
};

/** 查询用户所属用户组 */
export const queryUserGroups = (userName: string) => {
  return axios.request({
    url: '/dataplan/metric/permission/user/list',
    method: 'post',
    data: { userName },
  });
};

/** 查询用户组详情（含权限规则） */
export const queryGroupDetail = (groupId: number) => {
  return axios.request({
    url: `/dataplan/metric/permission/secondaryGroup/detail/${groupId}`,
    method: 'get',
  });
};

/** 【独立模式】免密登录 */
export const abiAccessTokenLogin: any = (params: { workspaceId: number; projectId: number; userId: string }) => {
  return axios.request({
    url: '/user/abi-accesstoken-login',
    method: 'post',
    data: { ...params, sourceSystem: isFinancialAI ? fimaSystem : undefined },
  });
};
