/*
 * @Description: GTM 按钮权限接口：复用 msc-front 盘古平台菜单按钮权限（与 msc-front use-button-permission 一致）
 */
import { GTM_PERMISSIONS } from '../../constants/gtm';
import { USE_GTM_MOCK, gtmRequest, mockSuccess, unwrap } from './request';

// mock 模式下模拟部分权限的 localStorage 键
const MOCK_PERMISSION_KEY = 'gtm-mock-permissions';

/** 菜单按钮 */
export interface IMenuButton {
  butCode: string;
  butName: string;
}

/**
 * 获取当前用户在菜单下有权限的按钮列表
 * mock 模式（本地开发无 msc 登录态）默认拥有全部权限
 * @param {string} menuCode 菜单编码
 * @returns {Promise<IMenuButton[]>} 有权限的按钮
 */
export function getMenuButtonsApi(menuCode: string): Promise<IMenuButton[]> {
  if (USE_GTM_MOCK) {
    // 本地调试可在 localStorage 设置 gtm-mock-permissions（逗号分隔的权限项，如 "daily,dailyExport"）模拟部分权限
    const override = localStorage.getItem(MOCK_PERMISSION_KEY);
    const keys = override === null ? Object.keys(GTM_PERMISSIONS) : override.split(',').map((key) => key.trim());
    const buttons = Object.entries(GTM_PERMISSIONS)
      .filter(([key]) => keys.includes(key))
      .map(([butName, butCode]) => ({ butCode, butName }));
    return unwrap(mockSuccess(buttons, 100));
  }
  return unwrap(
    gtmRequest<IMenuButton[]>({ url: `/gtm/msc/system/menu/listButtonsByMenuCodeForMicro/${menuCode}`, method: 'get' }),
  );
}
