/*
 * @Description: GTM 主数据接口：品类/品类细分下拉、渠道下拉（来自 GTM 后端汇总表，受数据权限裁剪，不做缓存）
 * 后端路径为 /api/v1/master-data/*，前端统一加 /gtm/gtm-backed 前缀，由 Nginx / dev proxy 去掉该前缀后转发。
 */
import type { ICategoryOption, IChannelOption } from '../../types/gtm';
import { gtmRequest, unwrap } from './request';

/**
 * 获取品类下拉项（含品类细分 children）
 * @returns {Promise<ICategoryOption[]>} 品类选项（按数据量降序）
 */
export function getCategoryOptionsApi(): Promise<ICategoryOption[]> {
  return unwrap(gtmRequest<ICategoryOption[]>({ url: '/gtm/gtm-backed/api/v1/master-data/categories', method: 'get' }));
}

/**
 * 获取渠道下拉项（code 与 name 均为渠道中文名）
 * @returns {Promise<IChannelOption[]>} 渠道选项
 */
export function getChannelOptionsApi(): Promise<IChannelOption[]> {
  return unwrap(gtmRequest<IChannelOption[]>({ url: '/gtm/gtm-backed/api/v1/master-data/channels', method: 'get' }));
}
