/*
 * @Description: 重点产品（销额·销量·均价）接口：指标查询、已选型号读取与保存
 */
import dayjs from 'dayjs';
import { resolvePeriodRange } from '../../utils/gtm-format';
import type { IDailyFilter, IKeyProduct, IKeyProductTrend } from '../../types/gtm';
import { randomInt } from './mock-data';
import { USE_GTM_MOCK, USE_GTM_MOCK_EMPTY, gtmRequest, mockSuccess, unwrap } from './request';

// 最多可选重点产品型号数
export const KEY_PRODUCT_MAX = 3;
// Mock 模式下已选型号的本地存储 key
const MOCK_STORAGE_KEY = 'gtm-key-product-models';
// Mock 模式下默认的重点产品型号
const MOCK_DEFAULT_MODELS = ['65E7Q', '75E8N Pro', '55E5N'];
// 趋势天数
const TREND_DAYS = 6;

/**
 * 读取 Mock 模式下已选型号
 * @returns {string[]} 型号列表
 */
function readMockModels(): string[] {
  try {
    const raw = localStorage.getItem(MOCK_STORAGE_KEY);
    const list = raw ? (JSON.parse(raw) as unknown) : null;
    if (Array.isArray(list) && list.every((item) => typeof item === 'string')) {
      return list as string[];
    }
  } catch (error) {
    // 本地存储不可用时使用默认型号
  }
  return MOCK_DEFAULT_MODELS;
}

/**
 * 生成 Mock 趋势数据（结束日期为周期结束日）
 * @param {IDailyFilter} filter 筛选条件
 * @returns {IKeyProductTrend[]} 趋势
 */
function createMockTrend(filter: IDailyFilter): IKeyProductTrend[] {
  const end = dayjs(resolvePeriodRange(filter.period)[1]);
  return Array.from({ length: TREND_DAYS }, (_, index) => ({
    date: end.subtract(TREND_DAYS - 1 - index, 'day').format('MM/DD'),
    sales: randomInt(20, 36),
    avgPrice: randomInt(2800, 3600),
  }));
}

/**
 * 获取重点产品经营指标
 * @param {IDailyFilter} filter 筛选条件
 * @returns {Promise<IKeyProduct[]>} 重点产品列表
 */
export function getKeyProductsApi(filter: IDailyFilter): Promise<IKeyProduct[]> {
  if (USE_GTM_MOCK_EMPTY) {
    return unwrap(mockSuccess<IKeyProduct[]>([]));
  }
  if (USE_GTM_MOCK) {
    const list = readMockModels().map((model) => ({
      model,
      sales: randomInt(1200, 2400),
      salesDelta: Number((Math.random() * 20 - 8).toFixed(1)),
      amount: Number((Math.random() * 800 + 300).toFixed(1)),
      amountDelta: Number((Math.random() * 20 - 14).toFixed(1)),
      avgPrice: randomInt(4800, 6200),
      avgPriceDelta: Number((Math.random() * 6 - 4).toFixed(1)),
      trend: createMockTrend(filter),
    }));
    return unwrap(mockSuccess<IKeyProduct[]>(list, 600));
  }
  return unwrap(gtmRequest<IKeyProduct[]>({ url: '/gtm/gtm-backed/daily/key-products', method: 'post', data: filter }));
}

/**
 * 保存重点产品型号
 * @param {string[]} models 型号（最多 KEY_PRODUCT_MAX 个）
 * @returns {Promise<void>} 完成
 */
export function saveKeyProductModelsApi(models: string[]): Promise<void> {
  if (USE_GTM_MOCK) {
    localStorage.setItem(MOCK_STORAGE_KEY, JSON.stringify(models));
    return unwrap(mockSuccess<void>(undefined, 300));
  }
  return unwrap(gtmRequest<void>({ url: '/gtm/gtm-backed/daily/key-products/models', method: 'post', data: { models } }));
}

/**
 * 获取已选重点产品型号
 * @returns {Promise<string[]>} 型号列表
 */
export function getKeyProductModelsApi(): Promise<string[]> {
  if (USE_GTM_MOCK) {
    return unwrap(mockSuccess<string[]>(readMockModels(), 100));
  }
  return unwrap(gtmRequest<string[]>({ url: '/gtm/gtm-backed/daily/key-products/models', method: 'get' }));
}
